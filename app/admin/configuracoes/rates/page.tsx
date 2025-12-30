'use client';

import { useState, useEffect } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

interface Rate {
  id?: number;
  name: string;
  exp: number;
  job: number;
  drop: number;
  damage_bonus: number;
  defense_bonus: number;
  drop_bonus: number;
}

export default function RatesConfigPage() {
  const [rates, setRates] = useState<Rate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadRates();
  }, []);

  const loadRates = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/rates');
      if (res.data.rates) {
        const ratesArray = Object.entries(res.data.rates).map(([key, value]: [string, any]) => ({
          name: key,
          exp: value.exp || 1,
          job: value.job || 1,
          drop: value.drop || 1,
          damage_bonus: value.damage_bonus || 0,
          defense_bonus: value.defense_bonus || 0,
          drop_bonus: value.drop_bonus || 0,
        }));
        setRates(ratesArray);
      }
    } catch (error) {
      console.error('Erro ao carregar rates:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateRate = (index: number, field: keyof Rate, value: any) => {
    const updated = [...rates];
    updated[index] = { ...updated[index], [field]: value };
    setRates(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const ratesObj: Record<string, any> = {};
      rates.forEach(rate => {
        ratesObj[rate.name] = {
          exp: Number(rate.exp),
          job: Number(rate.job),
          drop: Number(rate.drop),
          damage_bonus: Number(rate.damage_bonus),
          defense_bonus: Number(rate.defense_bonus),
          drop_bonus: Number(rate.drop_bonus),
        };
      });

      await axios.post('/api/admin/settings', {
        settings: { rates: JSON.stringify(ratesObj) },
        group: 'rates'
      });

      alert('Rates salvos com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar rates. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Rates & Progression</h1>
        <p className="text-gray-400">Configure os rates e sistema de progressão</p>
      </div>

      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="space-y-4">
          {rates.map((rate, index) => (
            <div key={index} className="border border-gray-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-4 capitalize">{rate.name}</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-2">EXP</label>
                  <input
                    type="number"
                    value={rate.exp}
                    onChange={(e) => updateRate(index, 'exp', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">JOB</label>
                  <input
                    type="number"
                    value={rate.job}
                    onChange={(e) => updateRate(index, 'job', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">DROP</label>
                  <input
                    type="number"
                    value={rate.drop}
                    onChange={(e) => updateRate(index, 'drop', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Bônus Dano (%)</label>
                  <input
                    type="number"
                    value={rate.damage_bonus}
                    onChange={(e) => updateRate(index, 'damage_bonus', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Bônus Defesa (%)</label>
                  <input
                    type="number"
                    value={rate.defense_bonus}
                    onChange={(e) => updateRate(index, 'defense_bonus', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-2">Bônus Drop (%)</label>
                  <input
                    type="number"
                    value={rate.drop_bonus}
                    onChange={(e) => updateRate(index, 'drop_bonus', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-2 bg-yellow-500 text-gray-900 font-medium rounded-lg hover:bg-yellow-400 transition-colors disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Salvando...' : 'Salvar Rates'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
