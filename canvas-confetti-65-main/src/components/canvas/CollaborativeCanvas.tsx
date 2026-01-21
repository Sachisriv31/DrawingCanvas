import React, { useEffect, useCallback, useState } from 'react';
import { useCanvas } from '@/hooks/useCanvas';
import { useRealtimeCanvas } from '@/hooks/useRealtimeCanvas';
import { Toolbar } from './Toolbar';
import { UsersPanel } from './UsersPanel';
import { RemoteCursors } from './RemoteCursors';
import { Stroke } from '@/types/canvas';

export const CollaborativeCanvas: React.FC = () => {
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const handleStrokeComplete = useCallback((stroke: Stroke) => {
    broadcastStrokeComplete(stroke);
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const handleStrokeUpdate = useCallback((stroke: Partial<Stroke> & { id: string }) => {
    broadcastStrokeUpdate(stroke);
  }, []);

  const {
    canvasRef,
    tool,
    setTool,
    color,
    setColor,
    strokeWidth,
    setStrokeWidth,
    initCanvas,
    startDrawing,
    draw,
    endDrawing,
    addRemoteStroke,
    updateRemoteStroke,
    removeStroke,
    clearCanvas,
    redrawCanvas,
  } = useCanvas(handleStrokeComplete, handleStrokeUpdate);

  const {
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
  } = useRealtimeCanvas();

  // Set up remote stroke handlers
  useEffect(() => {
    setStrokeHandlers({
      onRemoteStroke: addRemoteStroke,
      onRemoteStrokeUpdate: updateRemoteStroke,
      onRemoteStrokeRemove: removeStroke,
    });
  }, [setStrokeHandlers, addRemoteStroke, updateRemoteStroke, removeStroke]);

  // Initialize canvas
  useEffect(() => {
    initCanvas();
  }, [initCanvas]);

  // Handle mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = startDrawing(e.nativeEvent, userId);
    if (pos) {
      updateCursor(pos, true);
    }
  }, [startDrawing, userId, updateCursor]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const pos = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    updateCursor(pos, false);
    draw(e.nativeEvent);
  }, [canvasRef, draw, updateCursor]);

  const handleMouseUp = useCallback(() => {
    endDrawing();
    updateCursor(null, false);
  }, [endDrawing, updateCursor]);

  const handleMouseLeave = useCallback(() => {
    endDrawing();
    updateCursor(null, false);
  }, [endDrawing, updateCursor]);

  // Touch events
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pos = startDrawing(e.nativeEvent, userId);
    if (pos) {
      updateCursor(pos, true);
    }
  }, [startDrawing, userId, updateCursor]);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    draw(e.nativeEvent);
  }, [draw]);

  const handleTouchEnd = useCallback(() => {
    endDrawing();
    updateCursor(null, false);
  }, [endDrawing, updateCursor]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'b' || e.key === 'B') {
        setTool('brush');
      } else if (e.key === 'e' || e.key === 'E') {
        setTool('eraser');
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setTool]);

  // Undo handler
  const handleUndo = useCallback(() => {
    const strokeId = undo();
    if (strokeId) {
      removeStroke(strokeId);
    }
  }, [undo, removeStroke]);

  // Redo handler
  const handleRedo = useCallback(() => {
    const stroke = redo();
    if (stroke) {
      addRemoteStroke(stroke);
    }
  }, [redo, addRemoteStroke]);

  // Clear handler
  const handleClear = useCallback(() => {
    if (confirm('Clear the entire canvas for everyone?')) {
      clearCanvas();
      broadcastClear();
    }
  }, [clearCanvas, broadcastClear]);

  return (
    <div className="w-full h-screen bg-background overflow-hidden relative">
      {/* Canvas */}
      <div className="absolute inset-0 canvas-container">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair touch-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />

        {/* Remote Cursors */}
        <RemoteCursors users={users} currentUserId={userId} />
      </div>

      {/* Toolbar - Bottom Center */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
        <Toolbar
          tool={tool}
          setTool={setTool}
          color={color}
          setColor={setColor}
          strokeWidth={strokeWidth}
          setStrokeWidth={setStrokeWidth}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClear={handleClear}
          canUndo={canUndo}
          canRedo={canRedo}
        />
      </div>

      {/* Users Panel - Top Right */}
      <div className="absolute top-4 right-4 z-10">
        <UsersPanel
          users={users}
          currentUserId={userId}
          isConnected={isConnected}
        />
      </div>

      {/* Room Info - Top Left */}
      <div className="absolute top-4 left-4 z-10">
        <div className="glass-panel px-4 py-2 animate-slide-up">
          <h1 className="text-lg font-semibold text-foreground">
            Collaborative Canvas
          </h1>
          <p className="text-xs text-muted-foreground">
            Draw together in real-time
          </p>
        </div>
      </div>

      {/* Connection Status Indicator */}
      {!isConnected && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
          <div className="glass-panel p-6 text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Connecting...</p>
          </div>
        </div>
      )}
    </div>
  );
};
