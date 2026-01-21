import React from 'react';
import { User, Point } from '@/types/canvas';
import { MousePointer2 } from 'lucide-react';

interface RemoteCursorsProps {
  users: Map<string, User>;
  currentUserId: string;
}

export const RemoteCursors: React.FC<RemoteCursorsProps> = ({
  users,
  currentUserId,
}) => {
  return (
    <>
      {Array.from(users.values())
        .filter((user) => user.id !== currentUserId && user.cursor)
        .map((user) => (
          <div
            key={user.id}
            className="user-cursor"
            style={{
              left: user.cursor!.x,
              top: user.cursor!.y,
              transform: 'translate(-2px, -2px)',
            }}
          >
            {/* Cursor Icon */}
            <MousePointer2
              size={20}
              style={{ color: user.color }}
              className="drop-shadow-lg"
              fill={user.color}
            />
            
            {/* User Name Tag */}
            <div
              className="absolute left-4 top-4 px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap"
              style={{
                backgroundColor: user.color,
                color: '#fff',
              }}
            >
              {user.name}
            </div>

            {/* Drawing Indicator */}
            {user.isDrawing && (
              <div
                className="absolute -top-1 -left-1 w-4 h-4 rounded-full animate-cursor-ping opacity-75"
                style={{ backgroundColor: user.color }}
              />
            )}
          </div>
        ))}
    </>
  );
};
