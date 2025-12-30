'use client';

import { useState, useEffect } from 'react';
import { Circle } from 'lucide-react';

interface ServerStatus {
  online: boolean;
  players_online: number;
  total_accounts: number;
  total_characters: number;
}

export default function ServerStatus() {
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // Atualizar a cada 30s
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/server/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      } else {
        // Valores padrão se a API falhar
        setStatus({
          online: false,
          players_online: 0,
          total_accounts: 0,
          total_characters: 0,
        });
      }
    } catch (error) {
      console.error('Erro ao buscar status:', error);
      // Valores padrão em caso de erro
      setStatus({
        online: false,
        players_online: 0,
        total_accounts: 0,
        total_characters: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  // Valores padrão
  const defaultStatus: ServerStatus = {
    online: false,
    players_online: 0,
    total_accounts: 0,
    total_characters: 0,
  };

  const currentStatus = status || defaultStatus;

  if (loading) {
    return (
      <div className="flex items-center space-x-2 text-gray-400">
        <Circle className="w-3 h-3 animate-pulse" />
        <span className="text-sm">Carregando...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3">
      <div className="flex items-center space-x-2">
        <Circle
          className={`w-3 h-3 ${
            currentStatus.online ? 'text-green-500 fill-green-500' : 'text-red-500 fill-red-500'
          }`}
        />
        <span className="text-sm text-gray-300">
          {currentStatus.online ? 'Online' : 'Offline'}
        </span>
      </div>
      {currentStatus.online && (
        <span className="text-sm text-gray-400 hidden sm:inline">
          {currentStatus.players_online || 0} jogadores
        </span>
      )}
    </div>
  );
}

