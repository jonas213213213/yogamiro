'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, UserCheck, UserCircle, Skull, Coins, CreditCard, RefreshCw, Globe, Download, ShoppingCart } from 'lucide-react';
import axios from 'axios';

interface ServerStats {
  players_online: number;
  total_login: number;
  total_chars: number;
  total_mvp_kills: number;
  total_zeny: number;
  total_cash: number;
  total_visits: number;
  total_downloads: number;
  monthly_sales: number;
}

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<ServerStats>({
    players_online: 0,
    total_login: 0,
    total_chars: 0,
    total_mvp_kills: 0,
    total_zeny: 0,
    total_cash: 0,
    total_visits: 0,
    total_downloads: 0,
    monthly_sales: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login?redirect=/admin');
      } else if (user.role !== 'admin' && user.role !== 'mod') {
        router.push('/');
      } else {
        loadStats();
        // Atualizar estatísticas a cada 30 segundos
        const interval = setInterval(() => {
          loadStats();
        }, 30000);
        return () => clearInterval(interval);
      }
    }
  }, [user, loading, router]);

  const loadStats = async () => {
    try {
      setRefreshing(true);
      const res = await axios.get('/api/admin/stats');
      if (res.data) {
        setStats(res.data);
      }
    } catch (error: any) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      setLoadingStats(false);
      setRefreshing(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(2) + 'B';
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    }
    return num.toLocaleString('pt-BR');
  };

  const formatCurrency = (num: number): string => {
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(2) + 'B';
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    }
    return num.toLocaleString('pt-BR');
  };

  if (loading || loadingStats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
    return null;
  }

  const statsCards = [
    {
      title: 'Players Online',
      value: stats.players_online,
      icon: Users,
      color: 'bg-green-500',
      description: 'Jogadores conectados no momento',
    },
    {
      title: 'Total de Login',
      value: stats.total_login,
      icon: UserCheck,
      color: 'bg-blue-500',
      description: 'Total de contas registradas',
    },
    {
      title: 'Total de Chars',
      value: stats.total_chars,
      icon: UserCircle,
      color: 'bg-purple-500',
      description: 'Total de personagens criados',
    },
    {
      title: 'Total de MVP Mortos',
      value: stats.total_mvp_kills,
      icon: Skull,
      color: 'bg-red-500',
      description: 'Total de MVPs derrotados',
    },
    {
      title: 'Total de Zeny',
      value: formatCurrency(stats.total_zeny),
      icon: Coins,
      color: 'bg-yellow-500',
      description: 'Soma total de zeny no servidor',
    },
    {
      title: 'Total de Cash',
      value: formatCurrency(stats.total_cash),
      icon: CreditCard,
      color: 'bg-indigo-500',
      description: 'Soma total de cash no servidor',
    },
    {
      title: 'Visitas ao Site',
      value: stats.total_visits,
      icon: Globe,
      color: 'bg-cyan-500',
      description: 'Total de visitantes únicos',
    },
    {
      title: 'Total de Downloads',
      value: stats.total_downloads,
      icon: Download,
      color: 'bg-orange-500',
      description: 'Total de downloads realizados',
    },
    {
      title: 'Vendas do Mês',
      value: `R$ ${formatCurrency(stats.monthly_sales)}`,
      icon: ShoppingCart,
      color: 'bg-emerald-500',
      description: 'Total de vendas no mês atual',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-heading text-white mb-2">Painel de Controle</h1>
          <p className="text-gray-400">Olá, {user.username}! Seja muito bem-vindo ao seu painel.</p>
        </div>
        <button
          onClick={loadStats}
          disabled={refreshing}
          className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Estatísticas do Servidor */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statsCards.map((card, index) => {
          const IconComponent = card.icon;
          return (
            <div
              key={index}
              className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.color} p-3 rounded-lg`}>
                  <IconComponent className="w-6 h-6 text-white" />
                </div>
                {refreshing && (
                  <RefreshCw className="w-4 h-4 text-gray-400 animate-spin" />
                )}
              </div>
              <h3 className="text-2xl font-heading text-white mb-1">{card.value}</h3>
              <p className="text-sm font-medium text-gray-300 mb-2">{card.title}</p>
              <p className="text-xs text-gray-400">{card.description}</p>
            </div>
          );
        })}
      </div>

      {/* Ações Rápidas */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-heading text-white mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            href="/admin/configuracoes/visual"
            className="bg-purple-500 rounded-lg p-4 text-white font-medium text-center hover:opacity-90 transition-opacity"
          >
            Visual & Textos
          </Link>
          <Link
            href="/admin/configuracoes/rates"
            className="bg-blue-500 rounded-lg p-4 text-white font-medium text-center hover:opacity-90 transition-opacity"
          >
            Gerenciar Rates
          </Link>
          <Link
            href="/admin/noticias?action=new"
            className="bg-green-500 rounded-lg p-4 text-white font-medium text-center hover:opacity-90 transition-opacity"
          >
            Criar Notícia
          </Link>
          <Link
            href="/admin/loja?action=new"
            className="bg-yellow-500 rounded-lg p-4 text-white font-medium text-center hover:opacity-90 transition-opacity"
          >
            Adicionar Item na Loja
          </Link>
        </div>
      </div>
    </div>
  );
}
