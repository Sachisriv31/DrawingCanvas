import React from 'react';
import { Users, Wifi, WifiOff } from 'lucide-react';
import { User } from '@/types/canvas';
import { cn } from '@/lib/utils';

interface UsersPanelProps {
  users: Map<string, User>;
  currentUserId: string;
  isConnected: boolean;
}

export const UsersPanel: React.FC<UsersPanelProps> = ({
  users,
  currentUserId,
  isConnected,
}) => {
  const userList = Array.from(users.values());

  return (
    <div className="glass-panel p-3 w-48 animate-slide-up">
      {/* Connection Status */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Users size={16} />
          <span>Online</span>
          <span className="text-muted-foreground">({userList.length})</span>
        </div>
        {isConnected ? (
          <div className="flex items-center gap-1.5 text-xs text-accent">
            <Wifi size={14} />
            <span>Live</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-destructive">
            <WifiOff size={14} />
            <span>Offline</span>
          </div>
        )}
      </div>

      {/* User List */}
      <div className="space-y-2">
        {userList.map((user) => (
          <div
            key={user.id}
            className={cn(
              'flex items-center gap-2 p-2 rounded-lg transition-colors',
              user.id === currentUserId && 'bg-secondary/50'
            )}
          >
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: user.color }}
            />
            <span className="text-sm truncate flex-1">
              {user.name}
              {user.id === currentUserId && (
                <span className="text-muted-foreground ml-1">(you)</span>
              )}
            </span>
            {user.isDrawing && (
              <div 
                className="w-2 h-2 rounded-full animate-pulse-soft"
                style={{ backgroundColor: user.color }}
              />
            )}
          </div>
        ))}

        {userList.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Connecting...
          </p>
        )}
      </div>
    </div>
  );
};
