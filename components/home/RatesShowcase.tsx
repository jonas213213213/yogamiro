'use client';

import { useState, useEffect } from 'react';
import { Check, Trophy, Zap, Shield } from 'lucide-react';
import { RateType } from '@/types';

interface Rates {
  [key: string]: {
    exp: number;
    job: number;
    drop: number;
  };
}

export default function RatesShowcase() {
  const [rates, setRates] = useState<Rates | null>(null);

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const res = await fetch('/api/rates');
      const data = await res.json();
      setRates(data.rates);
    } catch (error) {
      console.error('Erro ao buscar rates:', error);
    }
  };

  if (!rates) {
    return <div className="text-center text-gray-400 py-12">Carregando rates...</div>;
  }

  const rateInfo = [
    {
      key: 'ix' as RateType,
      name: 'IX Temporada',
      description: 'Desafio máximo - Progressão clássica',
      icon: Trophy,
      color: 'from-purple-500 to-purple-700',
      bonuses: ['+50% Dano em Nível 100+', '+30% Defesa em Nível 120+', '+20% Drop Extra'],
    },
    {
      key: '25x' as RateType,
      name: '25x',
      description: 'Equilíbrio perfeito - Progressão moderada',
      icon: Shield,
      color: 'from-blue-500 to-blue-700',
      bonuses: ['+30% Dano em Nível 110+', '+20% Defesa em Nível 130+', '+15% Drop Extra'],
    },
    {
      key: '50x' as RateType,
      name: '50x',
      description: 'Popular - Progressão rápida',
      icon: Zap,
      color: 'from-green-500 to-green-700',
      bonuses: ['+20% Dano em Nível 120+', '+15% Defesa em Nível 140+', '+10% Drop Extra'],
    },
    {
      key: '100x' as RateType,
      name: '100x',
      description: 'Rápido - Progressão acelerada',
      icon: Zap,
      color: 'from-yellow-500 to-yellow-700',
      bonuses: ['+10% Dano em Nível 130+', '+10% Defesa em Nível 150+', '+5% Drop Extra'],
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {rateInfo.map((rate) => {
        const Icon = rate.icon;
        const rateData = rates[rate.key];
        
        return (
          <div
            key={rate.key}
            className="bg-ro-dark-lighter rounded-lg p-6 card-hover border border-gray-700"
          >
            <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${rate.color} flex items-center justify-center mb-4 mx-auto`}>
              <Icon className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-heading text-center mb-2 text-yellow-500">
              {rate.name}
            </h3>
            <p className="text-center text-gray-400 mb-4 text-sm">{rate.description}</p>
            
            <div className="mb-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">EXP:</span>
                <span className="text-white font-semibold">{rateData.exp}x</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Job:</span>
                <span className="text-white font-semibold">{rateData.job}x</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Drop:</span>
                <span className="text-white font-semibold">{rateData.drop}x</span>
              </div>
            </div>

            <div className="border-t border-gray-700 pt-4">
              <p className="text-xs text-gray-500 mb-2">Bônus Progressivos:</p>
              <ul className="space-y-1">
                {rate.bonuses.map((bonus, idx) => (
                  <li key={idx} className="flex items-start text-xs text-gray-400">
                    <Check className="w-3 h-3 text-green-500 mr-1 mt-0.5 flex-shrink-0" />
                    <span>{bonus}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}


