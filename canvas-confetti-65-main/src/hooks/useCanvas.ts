import { useRef, useCallback, useState, useEffect } from 'react';
import { Point, Stroke, Tool, CanvasState, DrawOperation } from '@/types/canvas';

export const useCanvas = (
  onStrokeComplete: (stroke: Stroke) => void,
  onStrokeUpdate: (stroke: Partial<Stroke> & { id: string }) => void
) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<Map<string, Stroke>>(new Map());
  
  const [tool, setTool] = useState<Tool>('brush');
  const [color, setColor] = useState('#FFFFFF');
  const [strokeWidth, setStrokeWidth] = useState(4);

  // Initialize canvas
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = parent.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    contextRef.current = ctx;

    // Redraw all strokes
    redrawCanvas();
  }, []);

  // Clear and redraw all strokes
  const redrawCanvas = useCallback(() => {
    const ctx = contextRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    
    // Clear with background color
    ctx.fillStyle = 'hsl(230, 25%, 6%)';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // Draw grid
    drawGrid(ctx, canvas.width / dpr, canvas.height / dpr);

    // Draw all strokes
    strokesRef.current.forEach((stroke) => {
      drawStroke(ctx, stroke);
    });

    // Draw current stroke if exists
    if (currentStrokeRef.current) {
      drawStroke(ctx, currentStrokeRef.current);
    }
  }, []);

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const gridSize = 40;
    ctx.strokeStyle = 'hsl(230, 20%, 10%)';
    ctx.lineWidth = 0.5;

    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  // Draw a single stroke with path optimization
  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length < 2) return;

    ctx.beginPath();
    ctx.strokeStyle = stroke.tool === 'eraser' ? 'hsl(230, 25%, 6%)' : stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const points = stroke.points;
    
    // Use quadratic curves for smooth paths
    ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length - 1; i++) {
      const midPoint = {
        x: (points[i].x + points[i + 1].x) / 2,
        y: (points[i].y + points[i + 1].y) / 2,
      };
      ctx.quadraticCurveTo(points[i].x, points[i].y, midPoint.x, midPoint.y);
    }
    
    // Draw to the last point
    if (points.length > 1) {
      const lastPoint = points[points.length - 1];
      ctx.lineTo(lastPoint.x, lastPoint.y);
    }

    ctx.stroke();
  }, []);

  // Get mouse/touch position relative to canvas
  const getPosition = useCallback((e: MouseEvent | TouchEvent): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    
    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  // Start drawing
  const startDrawing = useCallback((e: MouseEvent | TouchEvent, userId: string) => {
    const pos = getPosition(e);
    if (!pos) return;

    isDrawingRef.current = true;
    
    const newStroke: Stroke = {
      id: `${userId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      points: [pos],
      color,
      width: strokeWidth,
      tool,
      timestamp: Date.now(),
    };
    
    currentStrokeRef.current = newStroke;
    
    // Broadcast stroke start
    onStrokeUpdate({ id: newStroke.id, ...newStroke });
    
    return pos;
  }, [color, strokeWidth, tool, getPosition, onStrokeUpdate]);

  // Continue drawing with point batching
  const draw = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return null;

    const pos = getPosition(e);
    if (!pos) return null;

    const currentStroke = currentStrokeRef.current;
    const lastPoint = currentStroke.points[currentStroke.points.length - 1];
    
    // Only add point if moved enough (reduces point density)
    const distance = Math.sqrt(
      Math.pow(pos.x - lastPoint.x, 2) + Math.pow(pos.y - lastPoint.y, 2)
    );
    
    if (distance < 2) return null;

    currentStroke.points.push(pos);
    
    // Draw incrementally for performance
    const ctx = contextRef.current;
    if (ctx && currentStroke.points.length >= 2) {
      const points = currentStroke.points;
      const len = points.length;
      
      ctx.beginPath();
      ctx.strokeStyle = currentStroke.tool === 'eraser' ? 'hsl(230, 25%, 6%)' : currentStroke.color;
      ctx.lineWidth = currentStroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      if (len === 2) {
        ctx.moveTo(points[0].x, points[0].y);
        ctx.lineTo(points[1].x, points[1].y);
      } else {
        const p1 = points[len - 3];
        const p2 = points[len - 2];
        const p3 = points[len - 1];
        
        const mid1 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const mid2 = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };
        
        ctx.moveTo(mid1.x, mid1.y);
        ctx.quadraticCurveTo(p2.x, p2.y, mid2.x, mid2.y);
      }
      
      ctx.stroke();
    }

    // Broadcast point update (batched)
    onStrokeUpdate({ 
      id: currentStroke.id, 
      points: currentStroke.points 
    });

    return pos;
  }, [getPosition, onStrokeUpdate]);

  // End drawing
  const endDrawing = useCallback(() => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;

    isDrawingRef.current = false;
    
    const completedStroke = currentStrokeRef.current;
    
    // Only save if we have actual points
    if (completedStroke.points.length >= 2) {
      strokesRef.current.set(completedStroke.id, completedStroke);
      onStrokeComplete(completedStroke);
    }
    
    currentStrokeRef.current = null;
  }, [onStrokeComplete]);

  // Add remote stroke
  const addRemoteStroke = useCallback((stroke: Stroke) => {
    strokesRef.current.set(stroke.id, stroke);
    
    // Draw incrementally
    const ctx = contextRef.current;
    if (ctx) {
      drawStroke(ctx, stroke);
    }
  }, [drawStroke]);

  // Update remote stroke in progress
  const updateRemoteStroke = useCallback((partialStroke: Partial<Stroke> & { id: string }) => {
    const existing = strokesRef.current.get(partialStroke.id);
    
    if (existing) {
      const updated = { ...existing, ...partialStroke };
      strokesRef.current.set(partialStroke.id, updated);
    } else if (partialStroke.points && partialStroke.userId) {
      // New remote stroke
      strokesRef.current.set(partialStroke.id, partialStroke as Stroke);
    }
    
    redrawCanvas();
  }, [redrawCanvas]);

  // Remove stroke (for undo)
  const removeStroke = useCallback((strokeId: string) => {
    strokesRef.current.delete(strokeId);
    redrawCanvas();
  }, [redrawCanvas]);

  // Clear all strokes
  const clearCanvas = useCallback(() => {
    strokesRef.current.clear();
    redrawCanvas();
  }, [redrawCanvas]);

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      initCanvas();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initCanvas]);

  return {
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
    strokes: strokesRef,
  };
};
