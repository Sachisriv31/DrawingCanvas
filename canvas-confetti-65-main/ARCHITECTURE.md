# Architecture Documentation

## Overview

This collaborative drawing canvas uses a client-side canvas rendering with real-time synchronization via Supabase Realtime channels.

## Data Flow Diagram

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    User A       │     │   Supabase      │     │    User B       │
│    Browser      │     │   Realtime      │     │    Browser      │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         │  Mouse/Touch Event    │                       │
         │────────────────►      │                       │
         │                       │                       │
         │  Local Canvas Render  │                       │
         │                       │                       │
         │  Broadcast Stroke     │                       │
         │──────────────────────►│                       │
         │                       │                       │
         │                       │  Relay to Subscribers │
         │                       │──────────────────────►│
         │                       │                       │
         │                       │      Render Stroke    │
         │                       │                       │
         │  Presence Update      │  Presence Update      │
         │──────────────────────►│◄──────────────────────│
         │                       │                       │
         │  Sync Presence State  │  Sync Presence State  │
         │◄─────────────────────►│◄─────────────────────►│
```

## Core Components

### 1. Canvas Engine (`useCanvas.ts`)

Handles all canvas drawing operations:

- **Path Optimization**: Uses quadratic curves for smooth strokes
- **Incremental Drawing**: Only redraws changed portions during active strokes
- **Point Batching**: Filters points by minimum distance (2px) to reduce data
- **HiDPI Support**: Scales canvas for retina displays

```typescript
// Smooth curve rendering using quadratic bezier
for (let i = 1; i < points.length - 1; i++) {
  const midPoint = {
    x: (points[i].x + points[i + 1].x) / 2,
    y: (points[i].y + points[i + 1].y) / 2,
  };
  ctx.quadraticCurveTo(points[i].x, points[i].y, midPoint.x, midPoint.y);
}
```

### 2. Real-time Layer (`useRealtimeCanvas.ts`)

Manages WebSocket communication via Supabase:

- **Broadcast Channel**: Stroke data transmitted to all connected clients
- **Presence**: Tracks user cursors and online status
- **Operation History**: Maintains undo/redo stack

## WebSocket Protocol

### Message Types

| Event | Payload | Purpose |
|-------|---------|---------|
| `stroke-start` | `Stroke` | New stroke initiated |
| `stroke-update` | `{id, points}` | Points added to stroke |
| `stroke-complete` | `Stroke` | Stroke finalized |
| `undo` | `{strokeId}` | Remove stroke |
| `redo` | `{stroke}` | Restore stroke |
| `clear` | `{}` | Clear canvas |

### Stroke Data Structure

```typescript
interface Stroke {
  id: string;          // Unique: `${userId}-${timestamp}-${random}`
  userId: string;      // Owner of stroke
  points: Point[];     // Array of {x, y} coordinates
  color: string;       // Hex color
  width: number;       // Stroke width in pixels
  tool: 'brush' | 'eraser';
  timestamp: number;   // Creation time
}
```

## Undo/Redo Strategy

### Approach: Operation-Based History

1. **Every completed stroke** becomes an operation in the history
2. **Global undo** removes the most recent operation (regardless of user)
3. **Redo** restores from the undone stack
4. **New actions** clear the redo stack

### Conflict Resolution

- Operations are **additive** - each stroke is independent
- No true conflicts since strokes don't modify each other
- Visual "conflicts" (overlapping) are intentional (layered drawing)
- Undo order is **temporal** - last action undone first

```typescript
// Undo broadcasts to all clients
const undo = () => {
  const lastOp = operations.pop();
  undoneOperations.push(lastOp);
  broadcast('undo', { strokeId: lastOp.stroke.id });
};
```

## Performance Decisions

### 1. Point Filtering
- Minimum 2px distance between points
- Reduces data transmission by ~70%
- Maintains visual quality

### 2. Incremental Rendering
- Only draw new segments, not entire stroke
- Full redraw only on undo/redo
- Maintains 60fps during active drawing

### 3. Batched Updates
- Points collected locally
- Broadcast every frame during drawing
- Complete stroke sent on mouse up

### 4. Canvas Layer Management
- Single canvas layer
- Background redrawn only when needed
- No off-screen buffers (simpler approach)

## Scalability Considerations

### Current Limits
- Tested with 5-10 concurrent users
- ~1000 strokes before performance degrades
- Single room/channel

### For 1000+ Users
- Implement spatial partitioning
- Use multiple channels per canvas region
- Add server-side stroke aggregation
- Implement lazy loading for stroke history
- Consider WebRTC for direct peer connections

## User Presence System

Uses Supabase Presence API:

```typescript
// Track user state
channel.track({
  name: userName,
  color: userColor,
  cursor: { x, y },
  isDrawing: boolean
});

// Listen for presence changes
channel.on('presence', { event: 'sync' }, () => {
  const state = channel.presenceState();
  // Update UI with all online users
});
```

## Error Handling

- **Network disconnect**: Operations queued locally
- **Reconnect**: Presence re-established automatically
- **Invalid data**: Silently ignored (defensive parsing)
- **Canvas resize**: Full redraw from stroke history
