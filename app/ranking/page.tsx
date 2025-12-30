'use client';

import { useEffect, useState } from 'react';
import { Trophy, Search } from 'lucide-react';
import { Character } from '@/types';

export default function RankingPage() {
  const [ranking, setRanking] = useState<Character[]>([]);
  const [type, setType] = useState('base_level');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchRanking();
  }, [type]);

  const fetchRanking = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ranking?type=${type}&limit=100`);
      const data = await res.json();
      setRanking(data.ranking || []);
    } catch (error) {
      console.error('Erro ao buscar ranking:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRanking = ranking.filter((char) =>
    char.name.toLowerCase().includes(search.toLowerCase())
  );

  const getMedal = (position: number) => {
    if (position === 1) return '🥇';
    if (position === 2) return '🥈';
    if (position === 3) return '🥉';
    return null;
  };

  return (
    <div className="min-h-screen bg-ro-dark py-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-heading text-yellow-500 mb-4">
            Ranking de Jogadores
          </h1>
          <p className="text-gray-400 text-lg">
            Os melhores jogadores do servidor
          </p>
        </div>

        {/* Filtros */}
        <div className="bg-ro-dark-lighter rounded-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar jogador..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              {['base_level', 'job_level', 'zeny'].map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    type === t
                      ? 'bg-yellow-500 text-black'
                      : 'bg-ro-dark text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {t === 'base_level' ? 'Nível Base' : t === 'job_level' ? 'Job Level' : 'Zeny'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabela de Ranking */}
        <div className="bg-ro-dark-lighter rounded-lg overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Carregando ranking...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-ro-dark">
                  <tr>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Posição</th>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Nome</th>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Classe</th>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Base</th>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Job</th>
                    <th className="px-6 py-4 text-left text-yellow-500 font-heading">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRanking.map((char, index) => (
                    <tr
                      key={char.id}
                      className="border-t border-gray-700 hover:bg-ro-dark transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          {getMedal(index + 1) ? (
                            <span className="text-2xl mr-2">{getMedal(index + 1)}</span>
                          ) : (
                            <Trophy className="w-5 h-5 text-gray-500 mr-2" />
                          )}
                          <span className="font-bold text-white">#{index + 1}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-white font-semibold">{char.name}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{char.class}</td>
                      <td className="px-6 py-4 text-white font-semibold">{char.base_level}</td>
                      <td className="px-6 py-4 text-white font-semibold">{char.job_level}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-yellow-500 text-black text-xs font-bold rounded">
                          {char.rate_type.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


