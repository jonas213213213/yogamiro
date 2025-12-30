'use client';

import { useEffect, useState } from 'react';
import { Users, UserPlus, TrendingUp, Server } from 'lucide-react';

interface ServerStats {
  online: boolean;
  players_online: number;
  total_accounts: number;
  total_characters: number;
}

export default function StatsSection() {
  const [stats, setStats] = useState<ServerStats | null>(null);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 60000); // Atualizar a cada minuto
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/server/status');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        // Se a API falhar, usar valores padrão
        setStats({
          online: false,
          players_online: 0,
          total_accounts: 0,
          total_characters: 0,
        });
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      // Em caso de erro, usar valores padrão
      setStats({
        online: false,
        players_online: 0,
        total_accounts: 0,
        total_characters: 0,
      });
    }
  };

  // Valores padrão se stats for null
  const defaultStats: ServerStats = {
    online: false,
    players_online: 0,
    total_accounts: 0,
    total_characters: 0,
  };

  const currentStats = stats || defaultStats;

  const statItems = [
    {
      icon: Server,
      label: 'Servidor',
      value: currentStats.online ? 'Online' : 'Offline',
      color: currentStats.online ? 'text-green-500' : 'text-red-500',
    },
    {
      icon: Users,
      label: 'Jogadores Online',
      value: (currentStats.players_online || 0).toLocaleString('pt-BR'),
      color: 'text-yellow-500',
    },
    {
      icon: UserPlus,
      label: 'Total de Contas',
      value: (currentStats.total_accounts || 0).toLocaleString('pt-BR'),
      color: 'text-blue-500',
    },
    {
      icon: TrendingUp,
      label: 'Personagens',
      value: (currentStats.total_characters || 0).toLocaleString('pt-BR'),
      color: 'text-purple-500',
    },
  ];

  return (
    <section className="py-20 bg-ro-dark">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="bg-ro-dark-lighter p-6 rounded-lg text-center card-hover"
              >
                <Icon className={`w-12 h-12 ${item.color} mx-auto mb-4`} />
                <div className={`text-3xl font-heading ${item.color} mb-2`}>
                  {item.value}
                </div>
                <div className="text-gray-400 text-sm">{item.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

