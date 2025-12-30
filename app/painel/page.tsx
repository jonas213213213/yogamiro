'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { User, Users, Trophy, Gift, Plus, Settings } from 'lucide-react';
import Link from 'next/link';

interface UserData {
  id: number;
  username: string;
  email: string;
  role: string;
  points: number;
  coins: number;
}

interface Character {
  id: number;
  name: string;
  class: string;
  base_level: number;
  job_level: number;
  rate_type: string;
}

export default function PainelPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user) {
      fetchData();
    }
  }, [user, authLoading]);

  const fetchData = async () => {
    try {
      const [userRes, charsRes] = await Promise.all([
        fetch('/api/auth/me', { credentials: 'include' }),
        fetch('/api/characters', { credentials: 'include' }),
      ]);

      const userData = await userRes.json();
      const charsData = await charsRes.json();

      setUserData(userData.user);
      setCharacters(charsData.characters || []);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-ro-dark py-12">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-heading text-yellow-500 mb-2">
            Bem-vindo, {user.username}!
          </h1>
          <p className="text-gray-400">Gerencie sua conta e personagens</p>
        </div>

        {/* Cards de Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-ro-dark-lighter p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Pontos</p>
                <p className="text-2xl font-bold text-white">{userData?.points || 0}</p>
              </div>
              <Gift className="w-8 h-8 text-yellow-500" />
            </div>
          </div>
          <div className="bg-ro-dark-lighter p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Coins</p>
                <p className="text-2xl font-bold text-white">{userData?.coins || 0}</p>
              </div>
              <Trophy className="w-8 h-8 text-yellow-500" />
            </div>
          </div>
          <div className="bg-ro-dark-lighter p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Personagens</p>
                <p className="text-2xl font-bold text-white">{characters.length}</p>
              </div>
              <Users className="w-8 h-8 text-yellow-500" />
            </div>
          </div>
          <div className="bg-ro-dark-lighter p-6 rounded-lg">
            <Link href="/painel/configuracoes" className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Configurações</p>
                <p className="text-lg font-semibold text-yellow-500">Editar</p>
              </div>
              <Settings className="w-8 h-8 text-yellow-500" />
            </Link>
          </div>
        </div>


        {/* Links Rápidos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/votacao"
            className="bg-ro-dark-lighter p-6 rounded-lg card-hover text-center"
          >
            <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl font-heading text-white mb-2">Votar no Servidor</h3>
            <p className="text-gray-400 text-sm">Ganhe pontos votando!</p>
          </Link>

          <Link
            href="/loja"
            className="bg-ro-dark-lighter p-6 rounded-lg card-hover text-center"
          >
            <Gift className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl font-heading text-white mb-2">Loja Virtual</h3>
            <p className="text-gray-400 text-sm">Compre itens e serviços</p>
          </Link>

          <Link
            href="/ranking"
            className="bg-ro-dark-lighter p-6 rounded-lg card-hover text-center"
          >
            <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl font-heading text-white mb-2">Ranking</h3>
            <p className="text-gray-400 text-sm">Veja os melhores jogadores</p>
          </Link>
        </div>
      </div>
    </div>
  );
}


