import React from 'react';
import { Card } from '@/components/ui/card';

interface ConnectionStatusProps {
  status: string;
  error: string | null;
  conversationId: string | null;
  callActive: boolean;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  status,
  error,
  conversationId,
  callActive
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'connected': return 'text-green-600 bg-green-50 border-green-200';
      case 'connecting': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'disconnected': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  if (!callActive && !error) return null;

  return (
    <Card className={`fixed top-4 right-4 z-50 p-3 ${getStatusColor()} max-w-sm`}>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            status === 'connected' ? 'bg-green-500 animate-pulse' : 
            status === 'connecting' ? 'bg-yellow-500 animate-pulse' : 
            'bg-gray-400'
          }`} />
          <span className="text-sm font-medium">Status: {status}</span>
        </div>
        
        {conversationId && (
          <div className="text-xs opacity-70">
            ID: {conversationId.substring(0, 8)}...
          </div>
        )}
        
        {error && (
          <div className="text-xs text-red-600 mt-2 p-2 bg-red-50 rounded border">
            Error: {error}
          </div>
        )}
        
        <div className="text-xs opacity-70">
          Call: {callActive ? 'Active' : 'Inactive'}
        </div>
      </div>
    </Card>
  );
};