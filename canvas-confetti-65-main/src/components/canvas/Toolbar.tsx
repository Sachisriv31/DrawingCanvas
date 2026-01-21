import React from 'react';
import { 
  Pencil, 
  Eraser, 
  Undo2, 
  Redo2, 
  Trash2,
  Minus,
  Circle,
} from 'lucide-react';
import { Tool, BRUSH_COLORS, STROKE_WIDTHS } from '@/types/canvas';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface ToolbarProps {
  tool: Tool;
  setTool: (tool: Tool) => void;
  color: string;
  setColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  tool,
  setTool,
  color,
  setColor,
  strokeWidth,
  setStrokeWidth,
  onUndo,
  onRedo,
  onClear,
  canUndo,
  canRedo,
}) => {
  return (
    <div className="glass-panel p-2 flex items-center gap-1 animate-slide-up">
      {/* Drawing Tools */}
      <div className="flex items-center gap-1 pr-2 border-r border-border">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setTool('brush')}
              className={cn(
                'toolbar-button',
                tool === 'brush' && 'toolbar-button-active'
              )}
            >
              <Pencil size={20} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Brush (B)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setTool('eraser')}
              className={cn(
                'toolbar-button',
                tool === 'eraser' && 'toolbar-button-active'
              )}
            >
              <Eraser size={20} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Eraser (E)</TooltipContent>
        </Tooltip>
      </div>

      {/* Colors */}
      <div className="flex items-center gap-1.5 px-2 border-r border-border">
        {BRUSH_COLORS.map((c) => (
          <Tooltip key={c}>
            <TooltipTrigger asChild>
              <button
                onClick={() => setColor(c)}
                className={cn(
                  'color-swatch',
                  color === c && 'color-swatch-active'
                )}
                style={{ backgroundColor: c }}
              />
            </TooltipTrigger>
            <TooltipContent>{c}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* Stroke Width */}
      <div className="flex items-center gap-1 px-2 border-r border-border">
        {STROKE_WIDTHS.map((w) => (
          <Tooltip key={w}>
            <TooltipTrigger asChild>
              <button
                onClick={() => setStrokeWidth(w)}
                className={cn(
                  'toolbar-button',
                  strokeWidth === w && 'toolbar-button-active'
                )}
              >
                <Circle 
                  size={w + 8} 
                  fill="currentColor"
                  className="min-w-[12px]"
                />
              </button>
            </TooltipTrigger>
            <TooltipContent>{w}px</TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* Undo/Redo */}
      <div className="flex items-center gap-1 px-2 border-r border-border">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={cn(
                'toolbar-button',
                !canUndo && 'opacity-40 cursor-not-allowed'
              )}
            >
              <Undo2 size={20} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className={cn(
                'toolbar-button',
                !canRedo && 'opacity-40 cursor-not-allowed'
              )}
            >
              <Redo2 size={20} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
        </Tooltip>
      </div>

      {/* Clear */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClear}
            className="toolbar-button text-destructive hover:text-destructive"
          >
            <Trash2 size={20} />
          </button>
        </TooltipTrigger>
        <TooltipContent>Clear Canvas</TooltipContent>
      </Tooltip>
    </div>
  );
};
