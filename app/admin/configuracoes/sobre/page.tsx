'use client';

import { useState, useEffect, useRef } from 'react';
import { Save, Plus, Trash2, ChevronDown, ChevronUp, Upload, X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface SobreConfig {
  sobre_titulo: string;
  sobre_descricao: string;
  sobre_imagem_fundo: string;
  sobre_rates_titulo: string;
  sobre_rates_descricao: string;
  sobre_valor1_titulo: string;
  sobre_valor1_descricao: string;
  sobre_valor1_imagem: string;
  sobre_valor2_titulo: string;
  sobre_valor2_descricao: string;
  sobre_valor2_imagem: string;
  sobre_valor3_titulo: string;
  sobre_valor3_descricao: string;
  sobre_valor3_imagem: string;
  sobre_valor4_titulo: string;
  sobre_valor4_descricao: string;
  sobre_valor4_imagem: string;
  sobre_espec_rates: string;
  sobre_espec_nivel: string;
  sobre_espec_episodios: string;
  sobre_espec_pvp: string;
  sobre_espec_woe: string;
  sobre_espec_custom: string;
}

interface Rate {
  key: string;
  name: string;
  description: string;
  exp: number;
  job: number;
  drop: number;
  damage_bonus: number;
  damage_bonus_level: number;
  defense_bonus: number;
  defense_bonus_level: number;
  drop_bonus: number;
  drop_bonus_level: number;
  exp_bonus: number;
  exp_bonus_level: number;
  job_bonus: number;
  job_bonus_level: number;
  color_from: string;
  color_to: string;
  order: number;
  enabled: boolean;
}

export default function InfoRatesConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedSections, setExpandedSections] = useState<string[]>(['hero', 'rates', 'valores']);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [dragActive, setDragActive] = useState<Record<string, boolean>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [config, setConfig] = useState<SobreConfig>({
    sobre_titulo: '',
    sobre_descricao: '',
    sobre_imagem_fundo: '',
    sobre_rates_titulo: '',
    sobre_rates_descricao: '',
    sobre_valor1_titulo: '',
    sobre_valor1_descricao: '',
    sobre_valor1_imagem: '',
    sobre_valor2_titulo: '',
    sobre_valor2_descricao: '',
    sobre_valor2_imagem: '',
    sobre_valor3_titulo: '',
    sobre_valor3_descricao: '',
    sobre_valor3_imagem: '',
    sobre_valor4_titulo: '',
    sobre_valor4_descricao: '',
    sobre_valor4_imagem: '',
    sobre_espec_rates: '',
    sobre_espec_nivel: '',
    sobre_espec_episodios: '',
    sobre_espec_pvp: '',
    sobre_espec_woe: '',
    sobre_espec_custom: '',
  });

  const [rates, setRates] = useState<Rate[]>([]);

  useEffect(() => {
    loadAll();

    // Prevenir comportamento padrão do navegador ao arrastar arquivos
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      await Promise.all([loadConfig(), loadRates()]);
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const res = await axios.get('/api/admin/sobre');
      if (res.data.sobre) {
        setConfig((prev) => ({ ...prev, ...res.data.sobre }));
      }
    } catch (error: any) {
      console.error('Erro ao carregar configurações:', error);
    }
  };

  const loadRates = async () => {
    try {
      const res = await axios.get('/api/rates');
      if (res.data.rates) {
        // Carregar configurações detalhadas dos rates
        let ratesConfig: Record<string, any> = {};
        try {
          const ratesConfigRes = await axios.get('/api/admin/rates/detailed');
          ratesConfig = ratesConfigRes.data.rates || {};
        } catch (e) {
          // Se não existir ainda, usar valores vazios
        }
        
        const ratesArray: Rate[] = Object.entries(res.data.rates).map(([key, value]: [string, any], index) => {
          const rateConfig = ratesConfig[key] || {};
          return {
            key,
            name: rateConfig.name || (key === 'ix' ? 'IX Temporada' : key),
            description: rateConfig.description || '',
            exp: value.exp || 1,
            job: value.job || 1,
            drop: value.drop || 1,
            damage_bonus: value.damage_bonus || rateConfig.damage_bonus || 0,
            damage_bonus_level: rateConfig.damage_bonus_level || 100,
            defense_bonus: value.defense_bonus || rateConfig.defense_bonus || 0,
            defense_bonus_level: rateConfig.defense_bonus_level || 120,
            drop_bonus: value.drop_bonus || rateConfig.drop_bonus || 0,
            drop_bonus_level: rateConfig.drop_bonus_level || 100,
            exp_bonus: rateConfig.exp_bonus || 0,
            exp_bonus_level: rateConfig.exp_bonus_level || 100,
            job_bonus: rateConfig.job_bonus || 0,
            job_bonus_level: rateConfig.job_bonus_level || 100,
            color_from: rateConfig.color_from || getDefaultColor(key, 'from'),
            color_to: rateConfig.color_to || getDefaultColor(key, 'to'),
            order: rateConfig.order !== undefined ? rateConfig.order : index,
            enabled: rateConfig.enabled !== undefined ? rateConfig.enabled : true,
          };
        });
        
        // Ordenar por order
        ratesArray.sort((a, b) => a.order - b.order);
        setRates(ratesArray);
      }
    } catch (error: any) {
      console.error('Erro ao carregar rates:', error);
      // Se não existir a API detalhada, criar rates básicos
      const defaultRates: Rate[] = [
        { key: 'ix', name: 'IX Temporada', description: 'Desafio máximo - Progressão clássica', exp: 1, job: 1, drop: 1, damage_bonus: 50, damage_bonus_level: 100, defense_bonus: 30, defense_bonus_level: 120, drop_bonus: 20, drop_bonus_level: 100, exp_bonus: 0, exp_bonus_level: 100, job_bonus: 0, job_bonus_level: 100, color_from: 'purple-500', color_to: 'purple-700', order: 0, enabled: true },
        { key: '25x', name: '25x', description: 'Equilíbrio perfeito - Progressão moderada', exp: 25, job: 25, drop: 25, damage_bonus: 30, damage_bonus_level: 110, defense_bonus: 20, defense_bonus_level: 130, drop_bonus: 15, drop_bonus_level: 100, exp_bonus: 0, exp_bonus_level: 100, job_bonus: 0, job_bonus_level: 100, color_from: 'blue-500', color_to: 'blue-700', order: 1, enabled: true },
        { key: '50x', name: '50x', description: 'Popular - Progressão rápida', exp: 50, job: 50, drop: 50, damage_bonus: 20, damage_bonus_level: 120, defense_bonus: 15, defense_bonus_level: 140, drop_bonus: 10, drop_bonus_level: 100, exp_bonus: 0, exp_bonus_level: 100, job_bonus: 0, job_bonus_level: 100, color_from: 'green-500', color_to: 'green-700', order: 2, enabled: true },
        { key: '100x', name: '100x', description: 'Rápido - Progressão acelerada', exp: 100, job: 100, drop: 100, damage_bonus: 10, damage_bonus_level: 130, defense_bonus: 10, defense_bonus_level: 150, drop_bonus: 5, drop_bonus_level: 100, exp_bonus: 0, exp_bonus_level: 100, job_bonus: 0, job_bonus_level: 100, color_from: 'yellow-500', color_to: 'yellow-700', order: 3, enabled: true },
      ];
      setRates(defaultRates);
    }
  };

  const getDefaultColor = (key: string, type: 'from' | 'to'): string => {
    const colors: Record<string, { from: string; to: string }> = {
      ix: { from: 'purple-500', to: 'purple-700' },
      '25x': { from: 'blue-500', to: 'blue-700' },
      '50x': { from: 'green-500', to: 'green-700' },
      '100x': { from: 'yellow-500', to: 'yellow-700' },
    };
    return colors[key]?.[type] || 'gray-500';
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    );
  };

  const handleConfigChange = (key: keyof SobreConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const uploadFile = async (file: File, field: string) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    try {
      setUploading(prev => ({ ...prev, [field]: true }));
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'sobre');

      const res = await axios.post('/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.url) {
        handleConfigChange(field as keyof SobreConfig, res.data.url);
        toast.success('Imagem enviada com sucesso!');
      }
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao fazer upload da imagem');
    } finally {
      setUploading(prev => ({ ...prev, [field]: false }));
      if (fileInputRefs.current[field]) {
        fileInputRefs.current[field]!.value = '';
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile(file, field);
  };

  const handleDrag = (e: React.DragEvent, field: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(prev => ({ ...prev, [field]: true }));
    } else if (e.type === 'dragleave') {
      setDragActive(prev => ({ ...prev, [field]: false }));
    }
  };

  const handleDrop = async (e: React.DragEvent, field: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [field]: false }));

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFile(e.dataTransfer.files[0], field);
    }
  };

  const updateRate = (index: number, field: keyof Rate, value: any) => {
    const updated = [...rates];
    updated[index] = { ...updated[index], [field]: value };
    setRates(updated);
  };

  const moveRate = (index: number, direction: 'up' | 'down') => {
    const updated = [...rates];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex >= 0 && newIndex < updated.length) {
      [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
      updated[index].order = index;
      updated[newIndex].order = newIndex;
      setRates(updated);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Salvar configurações da página
      await axios.post('/api/admin/sobre', { sobre: config });
      
      // Salvar rates
      const ratesObj: Record<string, any> = {};
      rates.forEach((rate, index) => {
        ratesObj[rate.key] = {
          exp: Number(rate.exp),
          job: Number(rate.job),
          drop: Number(rate.drop),
          damage_bonus: Number(rate.damage_bonus),
          damage_bonus_level: Number(rate.damage_bonus_level),
          defense_bonus: Number(rate.defense_bonus),
          defense_bonus_level: Number(rate.defense_bonus_level),
          drop_bonus: Number(rate.drop_bonus),
          drop_bonus_level: Number(rate.drop_bonus_level),
          exp_bonus: Number(rate.exp_bonus),
          exp_bonus_level: Number(rate.exp_bonus_level),
          job_bonus: Number(rate.job_bonus),
          job_bonus_level: Number(rate.job_bonus_level),
          name: rate.name,
          description: rate.description,
          color_from: rate.color_from,
          color_to: rate.color_to,
          order: index,
          enabled: rate.enabled,
        };
      });

      await axios.post('/api/admin/rates/detailed', { rates: ratesObj });
      
      // Salvar rates básicos também
      const basicRates: Record<string, any> = {};
      rates.forEach((rate) => {
        basicRates[rate.key] = {
          exp: Number(rate.exp),
          job: Number(rate.job),
          drop: Number(rate.drop),
          damage_bonus: Number(rate.damage_bonus),
          defense_bonus: Number(rate.defense_bonus),
          drop_bonus: Number(rate.drop_bonus),
        };
      });

      await axios.post('/api/admin/settings', {
        settings: { rates: JSON.stringify(basicRates) },
        group: 'rates'
      });

      toast.success('Todas as configurações salvas com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações. Tente novamente.');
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-heading text-white">Página Info & Rates</h1>
          <p className="text-gray-400">Configure todo o conteúdo da página Info e os Rates do servidor</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 bg-yellow-500 hover:bg-yellow-600 text-black px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Salvando...' : 'Salvar Tudo'}</span>
        </button>
      </div>

      {/* Seção Hero */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <button
          onClick={() => toggleSection('hero')}
          className="w-full flex items-center justify-between p-6 text-left"
        >
          <h2 className="text-2xl font-heading text-yellow-500">Seção Hero</h2>
          {expandedSections.includes('hero') ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        {expandedSections.includes('hero') && (
          <div className="p-6 pt-0 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Título Principal
              </label>
              <input
                type="text"
                value={config.sobre_titulo}
                onChange={(e) => handleConfigChange('sobre_titulo', e.target.value)}
                className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                placeholder="Sobre o YogamiRO"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Descrição
              </label>
              <textarea
                value={config.sobre_descricao}
                onChange={(e) => handleConfigChange('sobre_descricao', e.target.value)}
                rows={3}
                className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                placeholder="Um servidor privado de Ragnarok Online..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Imagem de Fundo (opcional)
              </label>
              <div
                className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                  dragActive['sobre_imagem_fundo']
                    ? 'border-yellow-500 bg-yellow-500/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'sobre_imagem_fundo');
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'sobre_imagem_fundo');
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'sobre_imagem_fundo');
                }}
                onDrop={(e) => handleDrop(e, 'sobre_imagem_fundo')}
              >
                <input
                  ref={(el) => (fileInputRefs.current['sobre_imagem_fundo'] = el)}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'sobre_imagem_fundo')}
                  className="hidden"
                  id="sobre_imagem_fundo-upload"
                />
                {config.sobre_imagem_fundo ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img
                        src={config.sobre_imagem_fundo.startsWith('http') 
                          ? config.sobre_imagem_fundo 
                          : config.sobre_imagem_fundo.startsWith('/') 
                            ? config.sobre_imagem_fundo 
                            : `/${config.sobre_imagem_fundo}`}
                        alt="Preview"
                        className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                      />
                      {uploading['sobre_imagem_fundo'] && (
                        <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                          <div className="text-white text-sm">Enviando...</div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleConfigChange('sobre_imagem_fundo', '')}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current['sobre_imagem_fundo']?.click()}
                      className="text-sm text-yellow-500 hover:text-yellow-400"
                    >
                      Trocar imagem
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <label
                      htmlFor="sobre_imagem_fundo-upload"
                      className="flex flex-col items-center cursor-pointer"
                    >
                      <div className="p-4 bg-gray-700 rounded-full mb-3">
                        <Upload className="w-8 h-8 text-gray-400" />
                      </div>
                      <div className="text-gray-300 mb-1">
                        <span className="text-yellow-500 hover:text-yellow-400">Clique para escolher</span>
                        {' ou arraste a imagem aqui'}
                      </div>
                      <div className="text-xs text-gray-500">
                        PNG, JPG, GIF até 5MB
                      </div>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Seção Rates */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <button
          onClick={() => toggleSection('rates')}
          className="w-full flex items-center justify-between p-6 text-left"
        >
          <h2 className="text-2xl font-heading text-yellow-500">Rates & Progression</h2>
          {expandedSections.includes('rates') ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        {expandedSections.includes('rates') && (
          <div className="p-6 pt-0 space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Título da Seção de Rates
                </label>
                <input
                  type="text"
                  value={config.sobre_rates_titulo}
                  onChange={(e) => handleConfigChange('sobre_rates_titulo', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Sistema Único de Rates Escolhíveis"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Descrição da Seção de Rates
                </label>
                <textarea
                  value={config.sobre_rates_descricao}
                  onChange={(e) => handleConfigChange('sobre_rates_descricao', e.target.value)}
                  rows={2}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Escolha sua experiência ao criar seu personagem..."
                />
              </div>
            </div>

            <div className="space-y-4">
              {rates.map((rate, index) => (
                <div key={rate.key} className="bg-gray-700 rounded-lg p-6 border border-gray-600">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-heading text-white capitalize">{rate.name}</h3>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => moveRate(index, 'up')}
                        disabled={index === 0}
                        className="p-1 text-gray-400 hover:text-white disabled:opacity-30"
                      >
                        <ChevronUp className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => moveRate(index, 'down')}
                        disabled={index === rates.length - 1}
                        className="p-1 text-gray-400 hover:text-white disabled:opacity-30"
                      >
                        <ChevronDown className="w-5 h-5" />
                      </button>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rate.enabled}
                          onChange={(e) => updateRate(index, 'enabled', e.target.checked)}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-sm text-gray-300">Ativo</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Nome do Rate</label>
                      <input
                        type="text"
                        value={rate.name}
                        onChange={(e) => updateRate(index, 'name', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Descrição</label>
                      <input
                        type="text"
                        value={rate.description}
                        onChange={(e) => updateRate(index, 'description', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Cor Inicial (Tailwind)</label>
                      <input
                        type="text"
                        value={rate.color_from}
                        onChange={(e) => updateRate(index, 'color_from', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                        placeholder="purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Cor Final (Tailwind)</label>
                      <input
                        type="text"
                        value={rate.color_to}
                        onChange={(e) => updateRate(index, 'color_to', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                        placeholder="purple-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">EXP</label>
                      <input
                        type="number"
                        value={rate.exp}
                        onChange={(e) => updateRate(index, 'exp', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">JOB</label>
                      <input
                        type="number"
                        value={rate.job}
                        onChange={(e) => updateRate(index, 'job', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">DROP</label>
                      <input
                        type="number"
                        value={rate.drop}
                        onChange={(e) => updateRate(index, 'drop', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                      />
                    </div>
                  </div>

                  <div className="border-t border-gray-600 pt-4">
                    <h4 className="text-sm font-semibold text-gray-300 mb-3">Bônus Progressivos</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-xs text-gray-400">Bônus Dano (%)</label>
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            value={rate.damage_bonus}
                            onChange={(e) => updateRate(index, 'damage_bonus', e.target.value)}
                            className="flex-1 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="50"
                          />
                          <input
                            type="number"
                            value={rate.damage_bonus_level}
                            onChange={(e) => updateRate(index, 'damage_bonus_level', e.target.value)}
                            className="w-20 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="Nível"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs text-gray-400">Bônus Defesa (%)</label>
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            value={rate.defense_bonus}
                            onChange={(e) => updateRate(index, 'defense_bonus', e.target.value)}
                            className="flex-1 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="30"
                          />
                          <input
                            type="number"
                            value={rate.defense_bonus_level}
                            onChange={(e) => updateRate(index, 'defense_bonus_level', e.target.value)}
                            className="w-20 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="Nível"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs text-gray-400">Bônus Drop (%)</label>
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            value={rate.drop_bonus}
                            onChange={(e) => updateRate(index, 'drop_bonus', e.target.value)}
                            className="flex-1 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="20"
                          />
                          <input
                            type="number"
                            value={rate.drop_bonus_level}
                            onChange={(e) => updateRate(index, 'drop_bonus_level', e.target.value)}
                            className="w-20 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="Nível"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs text-gray-400">Bônus EXP (%)</label>
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            value={rate.exp_bonus}
                            onChange={(e) => updateRate(index, 'exp_bonus', e.target.value)}
                            className="flex-1 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="0"
                          />
                          <input
                            type="number"
                            value={rate.exp_bonus_level}
                            onChange={(e) => updateRate(index, 'exp_bonus_level', e.target.value)}
                            className="w-20 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="Nível"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs text-gray-400">Bônus JOB (%)</label>
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            value={rate.job_bonus}
                            onChange={(e) => updateRate(index, 'job_bonus', e.target.value)}
                            className="flex-1 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="0"
                          />
                          <input
                            type="number"
                            value={rate.job_bonus_level}
                            onChange={(e) => updateRate(index, 'job_bonus_level', e.target.value)}
                            className="w-20 px-3 py-2 bg-gray-600 text-white rounded border border-gray-500 focus:outline-none focus:border-yellow-500"
                            placeholder="Nível"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Seção Valores */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <button
          onClick={() => toggleSection('valores')}
          className="w-full flex items-center justify-between p-6 text-left"
        >
          <h2 className="text-2xl font-heading text-yellow-500">Nossos Valores</h2>
          {expandedSections.includes('valores') ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        {expandedSections.includes('valores') && (
          <div className="p-6 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((num) => (
                <div key={num} className="bg-gray-700 p-4 rounded-lg space-y-3">
                  <h3 className="text-lg font-heading text-yellow-500">Valor {num}</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Título
                    </label>
                    <input
                      type="text"
                      value={config[`sobre_valor${num}_titulo` as keyof SobreConfig] as string}
                      onChange={(e) => handleConfigChange(`sobre_valor${num}_titulo` as keyof SobreConfig, e.target.value)}
                      className="w-full bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:border-yellow-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Descrição
                    </label>
                    <textarea
                      value={config[`sobre_valor${num}_descricao` as keyof SobreConfig] as string}
                      onChange={(e) => handleConfigChange(`sobre_valor${num}_descricao` as keyof SobreConfig, e.target.value)}
                      rows={3}
                      className="w-full bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:border-yellow-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Imagem (opcional - substitui o ícone)
                    </label>
                    <div
                      className={`relative border-2 border-dashed rounded-lg p-4 transition-colors ${
                        dragActive[`sobre_valor${num}_imagem`]
                          ? 'border-yellow-500 bg-yellow-500/10'
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      onDragEnter={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDrag(e, `sobre_valor${num}_imagem`);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDrag(e, `sobre_valor${num}_imagem`);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDrag(e, `sobre_valor${num}_imagem`);
                      }}
                      onDrop={(e) => handleDrop(e, `sobre_valor${num}_imagem`)}
                    >
                      <input
                        ref={(el) => (fileInputRefs.current[`sobre_valor${num}_imagem`] = el)}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, `sobre_valor${num}_imagem`)}
                        className="hidden"
                        id={`sobre_valor${num}_imagem-upload`}
                      />
                      {config[`sobre_valor${num}_imagem` as keyof SobreConfig] ? (
                        <div className="space-y-3">
                          <div className="relative inline-block">
                            <img
                              src={(config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string).startsWith('http') 
                                ? (config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string)
                                : (config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string).startsWith('/') 
                                  ? (config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string)
                                  : `/${config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string}`}
                              alt="Preview"
                              className="max-w-full h-auto max-h-32 rounded-lg border border-gray-600"
                            />
                            {uploading[`sobre_valor${num}_imagem`] && (
                              <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                                <div className="text-white text-sm">Enviando...</div>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => handleConfigChange(`sobre_valor${num}_imagem` as keyof SobreConfig, '')}
                              className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                          <p className="text-gray-400 text-sm mb-2">
                            Arraste uma imagem aqui ou clique para selecionar
                          </p>
                          <label
                            htmlFor={`sobre_valor${num}_imagem-upload`}
                            className="inline-flex items-center space-x-2 bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
                          >
                            <Upload className="w-4 h-4" />
                            <span>{uploading[`sobre_valor${num}_imagem`] ? 'Enviando...' : 'Escolher Imagem'}</span>
                          </label>
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Ou cole a URL da imagem
                      </label>
                      <input
                        type="url"
                        value={config[`sobre_valor${num}_imagem` as keyof SobreConfig] as string}
                        onChange={(e) => handleConfigChange(`sobre_valor${num}_imagem` as keyof SobreConfig, e.target.value)}
                        className="w-full bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:border-yellow-500 focus:outline-none"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Seção Especificações */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <button
          onClick={() => toggleSection('especificacoes')}
          className="w-full flex items-center justify-between p-6 text-left"
        >
          <h2 className="text-2xl font-heading text-yellow-500">Especificações do Servidor</h2>
          {expandedSections.includes('especificacoes') ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        {expandedSections.includes('especificacoes') && (
          <div className="p-6 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Rates Escolhíveis
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_rates}
                  onChange={(e) => handleConfigChange('sobre_espec_rates', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="IX Temporada, 25x, 50x, 100x"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Nível Máximo
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_nivel}
                  onChange={(e) => handleConfigChange('sobre_espec_nivel', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="175 / 60 (Job)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Episódios
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_episodios}
                  onChange={(e) => handleConfigChange('sobre_espec_episodios', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Atualizado regularmente"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  PvP
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_pvp}
                  onChange={(e) => handleConfigChange('sobre_espec_pvp', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Ativado e balanceado"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  WoE
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_woe}
                  onChange={(e) => handleConfigChange('sobre_espec_woe', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Guerras de guild disponíveis"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Conteúdo Custom
                </label>
                <input
                  type="text"
                  value={config.sobre_espec_custom}
                  onChange={(e) => handleConfigChange('sobre_espec_custom', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="Instâncias e eventos exclusivos"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
