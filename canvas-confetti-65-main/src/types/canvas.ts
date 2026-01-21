export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  userId: string;
  points: Point[];
  color: string;
  width: number;
  tool: 'brush' | 'eraser';
  timestamp: number;
}

export interface DrawOperation {
  id: string;
  type: 'add' | 'remove';
  stroke: Stroke;
  userId: string;
  timestamp: number;
}

export interface User {
  id: string;
  name: string;
  color: string;
  cursor: Point | null;
  isDrawing: boolean;
}

export interface CanvasState {
  strokes: Map<string, Stroke>;
  operations: DrawOperation[];
  undoneOperations: DrawOperation[];
}

export type Tool = 'brush' | 'eraser';

export const USER_COLORS = [
  'hsl(0, 84%, 60%)',     // Red
  'hsl(142, 71%, 45%)',   // Green
  'hsl(38, 92%, 50%)',    // Orange
  'hsl(262, 83%, 58%)',   // Purple
  'hsl(172, 66%, 50%)',   // Teal
  'hsl(330, 81%, 60%)',   // Pink
];

export const BRUSH_COLORS = [
  '#FFFFFF',
  '#EF4444',
  '#F97316',
  '#EAB308',
  '#22C55E',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
];

export const STROKE_WIDTHS = [2, 4, 8, 12, 20];
