'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

const CLASSES = [
  'Novice', 'Swordman', 'Mage', 'Archer', 'Acolyte', 'Merchant', 'Thief'
];

const RATES = [
  { value: 'ix', label: 'IX Temporada', desc: 'Desafio máximo' },
  { value: '25x', label: '25x', desc: 'Equilíbrio perfeito' },
  { value: '50x', label: '50x', desc: 'Progressão rápida' },
  { value: '100x', label: '100x', desc: 'Progressão acelerada' },
];

export default function NovoPersonagemPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    class: '',
    rate_type: '50x',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.class || !formData.rate_type) {
      toast.error('Preencha todos os campos');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('Personagem criado com sucesso!');
        router.push('/painel');
      } else {
        toast.error(data.error || 'Erro ao criar personagem');
      }
    } catch (error) {
      toast.error('Erro ao criar personagem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ro-dark py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="bg-ro-dark-lighter rounded-lg p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-500 rounded-full mb-4">
              <UserPlus className="w-8 h-8 text-black" />
            </div>
            <h1 className="text-3xl font-heading text-white mb-2">Criar Personagem</h1>
            <p className="text-gray-400">Escolha seu nome, classe e rate</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Nome do Personagem
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                placeholder="Digite o nome"
                required
                maxLength={24}
                minLength={4}
              />
              <p className="text-xs text-gray-500 mt-1">4-24 caracteres</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Classe Inicial
              </label>
              <select
                value={formData.class}
                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                className="input-field"
                required
              >
                <option value="">Selecione uma classe</option>
                {CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Rate de Experiência
              </label>
              <p className="text-xs text-gray-500 mb-3">
                Escolha sua experiência de jogo. Cada rate oferece bônus progressivos únicos.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {RATES.map((rate) => (
                  <label
                    key={rate.value}
                    className={`relative flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                      formData.rate_type === rate.value
                        ? 'border-yellow-500 bg-yellow-500 bg-opacity-10'
                        : 'border-gray-600 hover:border-gray-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rate_type"
                      value={rate.value}
                      checked={formData.rate_type === rate.value}
                      onChange={(e) => setFormData({ ...formData, rate_type: e.target.value })}
                      className="sr-only"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-white">{rate.label}</div>
                      <div className="text-sm text-gray-400">{rate.desc}</div>
                    </div>
                    {formData.rate_type === rate.value && (
                      <div className="absolute top-2 right-2 w-4 h-4 bg-yellow-500 rounded-full" />
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="bg-yellow-500 bg-opacity-10 border border-yellow-500 rounded-lg p-4">
              <p className="text-sm text-yellow-200">
                <strong>Importante:</strong> A escolha da rate é permanente para este personagem.
                Cada rate possui bônus progressivos que são desbloqueados conforme você avança
                de nível.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1 disabled:opacity-50"
              >
                {loading ? 'Criando...' : 'Criar Personagem'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}



