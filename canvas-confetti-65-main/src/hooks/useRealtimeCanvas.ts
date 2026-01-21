import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Stroke, User, DrawOperation, USER_COLORS, Point } from '@/types/canvas';
import { RealtimeChannel } from '@supabase/supabase-js';

interface RealtimeCanvasState {
  users: Map<string, User>;
  operations: DrawOperation[];
  undoneOperations: DrawOperation[];
}

export const useRealtimeCanvas = (roomId: string = 'main-room') => {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [userId] = useState(() => `user-${Math.random().toString(36).substr(2, 9)}`);
  const [userName] = useState(() => `User ${Math.floor(Math.random() * 1000)}`);
  const [userColor] = useState(() => USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]);
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const [isConnected, setIsConnected] = useState(false);
  
  const operationsRef = useRef<DrawOperation[]>([]);
  const undoneOperationsRef = useRef<DrawOperation[]>([]);
  
  const strokeHandlersRef = useRef<{
    onRemoteStroke: (stroke: Stroke) => void;
    onRemoteStrokeUpdate: (stroke: Partial<Stroke> & { id: string }) => void;
    onRemoteStrokeRemove: (strokeId: string) => void;
  } | null>(null);

  // Set stroke handlers
  const setStrokeHandlers = useCallback((handlers: {
    onRemoteStroke: (stroke: Stroke) => void;
    onRemoteStrokeUpdate: (stroke: Partial<Stroke> & { id: string }) => void;
    onRemoteStrokeRemove: (strokeId: string) => void;
  }) => {
    strokeHandlersRef.current = handlers;
  }, []);

  // Initialize channel
  useEffect(() => {
    const channel = supabase.channel(roomId, {
      config: {
        broadcast: { self: false },
        presence: { key: userId },
      },
    });

    // Handle presence sync
    channel.on('presence', { event: 'sync' }, () => {
      const presenceState = channel.presenceState();
      const newUsers = new Map<string, User>();
      
      Object.entries(presenceState).forEach(([key, presences]) => {
        const presence = presences[0] as any;
        if (presence) {
          newUsers.set(key, {
            id: key,
            name: presence.name || `User ${key.slice(-4)}`,
            color: presence.color || USER_COLORS[0],
            cursor: presence.cursor || null,
            isDrawing: presence.isDrawing || false,
          });
        }
      });
      
      setUsers(newUsers);
    });

    // Handle broadcast messages
    channel.on('broadcast', { event: 'stroke-start' }, ({ payload }) => {
      if (payload.userId !== userId && strokeHandlersRef.current) {
        strokeHandlersRef.current.onRemoteStrokeUpdate(payload);
      }
    });

    channel.on('broadcast', { event: 'stroke-update' }, ({ payload }) => {
      if (payload.userId !== userId && strokeHandlersRef.current) {
        strokeHandlersRef.current.onRemoteStrokeUpdate(payload);
      }
    });

    channel.on('broadcast', { event: 'stroke-complete' }, ({ payload }) => {
      if (payload.userId !== userId && strokeHandlersRef.current) {
        operationsRef.current.push({
          id: `op-${Date.now()}`,
          type: 'add',
          stroke: payload,
          userId: payload.userId,
          timestamp: Date.now(),
        });
        strokeHandlersRef.current.onRemoteStroke(payload);
      }
    });

    channel.on('broadcast', { event: 'undo' }, ({ payload }) => {
      if (strokeHandlersRef.current) {
        strokeHandlersRef.current.onRemoteStrokeRemove(payload.strokeId);
      }
    });

    channel.on('broadcast', { event: 'redo' }, ({ payload }) => {
      if (strokeHandlersRef.current) {
        strokeHandlersRef.current.onRemoteStroke(payload.stroke);
      }
    });

    channel.on('broadcast', { event: 'clear' }, () => {
      operationsRef.current = [];
      undoneOperationsRef.current = [];
      if (strokeHandlersRef.current) {
        // Clear will be handled by redrawing with empty strokes
        window.location.reload(); // Simple approach for clear
      }
    });

    // Subscribe
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true);
        await channel.track({
          name: userName,
          color: userColor,
          cursor: null,
          isDrawing: false,
        });
      }
    });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
    };
  }, [roomId, userId, userName, userColor]);

  // Broadcast stroke start
  const broadcastStrokeStart = useCallback((stroke: Stroke) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'stroke-start',
      payload: stroke,
    });
  }, []);

  // Broadcast stroke update
  const broadcastStrokeUpdate = useCallback((stroke: Partial<Stroke> & { id: string }) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'stroke-update',
      payload: { ...stroke, userId },
    });
  }, [userId]);

  // Broadcast stroke complete
  const broadcastStrokeComplete = useCallback((stroke: Stroke) => {
    operationsRef.current.push({
      id: `op-${Date.now()}`,
      type: 'add',
      stroke,
      userId,
      timestamp: Date.now(),
    });
    // Clear redo stack on new action
    undoneOperationsRef.current = [];

    channelRef.current?.send({
      type: 'broadcast',
      event: 'stroke-complete',
      payload: stroke,
    });
  }, [userId]);

  // Update cursor position
  const updateCursor = useCallback((cursor: Point | null, isDrawing: boolean) => {
    channelRef.current?.track({
      name: userName,
      color: userColor,
      cursor,
      isDrawing,
    });
  }, [userName, userColor]);

  // Undo last operation (global)
  const undo = useCallback(() => {
    if (operationsRef.current.length === 0) return null;

    const lastOp = operationsRef.current.pop()!;
    undoneOperationsRef.current.push(lastOp);

    channelRef.current?.send({
      type: 'broadcast',
      event: 'undo',
      payload: { strokeId: lastOp.stroke.id },
    });

    return lastOp.stroke.id;
  }, []);

  // Redo last undone operation
  const redo = useCallback(() => {
    if (undoneOperationsRef.current.length === 0) return null;

    const redoOp = undoneOperationsRef.current.pop()!;
    operationsRef.current.push(redoOp);

    channelRef.current?.send({
      type: 'broadcast',
      event: 'redo',
      payload: { stroke: redoOp.stroke },
    });

    return redoOp.stroke;
  }, []);

  // Clear canvas
  const broadcastClear = useCallback(() => {
    operationsRef.current = [];
    undoneOperationsRef.current = [];
    
    channelRef.current?.send({
      type: 'broadcast',
      event: 'clear',
      payload: {},
    });
  }, []);

  return {
    userId,
    userName,
    userColor,
    users,
    isConnected,
    setStrokeHandlers,
    broadcastStrokeStart,
    broadcastStrokeUpdate,
    broadcastStrokeComplete,
    updateCursor,
    undo,
    redo,
    broadcastClear,
    canUndo: () => operationsRef.current.length > 0,
    canRedo: () => undoneOperationsRef.current.length > 0,
  };
};
