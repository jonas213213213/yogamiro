'use client';

import { useEffect, useState } from 'react';
import RatesShowcase from '@/components/home/RatesShowcase';
import { Trophy, Shield, Users, Heart } from 'lucide-react';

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

export default function SobrePage() {
  const [config, setConfig] = useState<SobreConfig>({
    sobre_titulo: 'Sobre o YogamiRO',
    sobre_descricao: 'Um servidor privado de Ragnarok Online focado em proporcionar a melhor experiência possível, com sistema único de rates escolhíveis e uma comunidade ativa e acolhedora.',
    sobre_rates_titulo: 'Sistema Único de Rates Escolhíveis',
    sobre_rates_descricao: 'Escolha sua experiência ao criar seu personagem. Cada rate oferece uma progressão diferente com bônus progressivos exclusivos.',
    sobre_valor1_titulo: 'Conquistas que Valem a Pena',
    sobre_valor1_descricao: 'Itens raros, títulos exclusivos e progressão duradoura. Cada conquista no RagnaTrue tem significado e valor real.',
    sobre_valor2_titulo: 'Ambiente Justo e Estável',
    sobre_valor2_descricao: 'Servidor estável, anti-cheat eficiente e moderação justa. Transparência em todas as decisões administrativas.',
    sobre_valor3_titulo: 'Respeito à Comunidade',
    sobre_valor3_descricao: 'Ouvimos o feedback dos jogadores e valorizamos cada membro da comunidade. Ambiente respeitoso e inclusivo para todos.',
    sobre_valor4_titulo: 'Progressão Prazerosa',
    sobre_valor4_descricao: 'Sistema justo de rates com recompensas significativas. Sensação de conquista em cada nível alcançado.',
    sobre_espec_rates: 'IX Temporada, 25x, 50x, 100x',
    sobre_espec_nivel: '175 / 60 (Job)',
    sobre_espec_episodios: 'Atualizado regularmente',
    sobre_espec_pvp: 'Ativado e balanceado',
    sobre_espec_woe: 'Guerras de guild disponíveis',
    sobre_espec_custom: 'Instâncias e eventos exclusivos',
  });

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/admin/sobre');
      if (res.ok) {
        const data = await res.json();
        if (data.sobre) {
          setConfig((prev) => ({ ...prev, ...data.sobre }));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar configurações da página Sobre:', error);
      // Manter valores padrão em caso de erro
    }
  };

  const valores = [
    { icon: Trophy, titulo: config.sobre_valor1_titulo, descricao: config.sobre_valor1_descricao, imagem: config.sobre_valor1_imagem },
    { icon: Shield, titulo: config.sobre_valor2_titulo, descricao: config.sobre_valor2_descricao, imagem: config.sobre_valor2_imagem },
    { icon: Users, titulo: config.sobre_valor3_titulo, descricao: config.sobre_valor3_descricao, imagem: config.sobre_valor3_imagem },
    { icon: Heart, titulo: config.sobre_valor4_titulo, descricao: config.sobre_valor4_descricao, imagem: config.sobre_valor4_imagem },
  ];

  const bgImageUrl = config.sobre_imagem_fundo 
    ? (config.sobre_imagem_fundo.startsWith('http') 
        ? config.sobre_imagem_fundo 
        : config.sobre_imagem_fundo.startsWith('/') 
          ? config.sobre_imagem_fundo 
          : `/${config.sobre_imagem_fundo}`)
    : null;

  return (
    <div 
      className="min-h-screen bg-ro-dark py-12 relative"
      style={{
        backgroundImage: bgImageUrl ? `url(${bgImageUrl})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Overlay escuro para melhorar legibilidade do texto */}
      {bgImageUrl && (
        <div className="absolute inset-0 bg-black/60 pointer-events-none"></div>
      )}
      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Section */}
        <section className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-heading text-yellow-500 mb-6">
            {config.sobre_titulo}
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            {config.sobre_descricao}
          </p>
        </section>

        {/* Sistema de Rates */}
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-heading text-yellow-500 mb-4">
              {config.sobre_rates_titulo}
            </h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              {config.sobre_rates_descricao}
            </p>
          </div>
          <RatesShowcase />
        </section>

        {/* Valores */}
        <section className="mb-16">
          <h2 className="text-4xl font-heading text-center text-yellow-500 mb-12">
            Nossos Valores
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {valores.map((valor, index) => {
              const IconComponent = valor.icon;
              const hasImage = valor.imagem && valor.imagem.trim() !== '';
              const imageUrl = hasImage 
                ? (valor.imagem.startsWith('http') 
                    ? valor.imagem 
                    : valor.imagem.startsWith('/') 
                      ? valor.imagem 
                      : `/${valor.imagem}`)
                : null;
              
              return (
                <div key={index} className="bg-ro-dark-lighter p-8 rounded-lg">
                  {hasImage && imageUrl ? (
                    <div className="mb-4">
                      <img
                        src={imageUrl}
                        alt={valor.titulo}
                        className="w-16 h-16 object-contain"
                      />
                    </div>
                  ) : (
                    <IconComponent className="w-16 h-16 text-yellow-500 mb-4" />
                  )}
                  <h3 className="text-2xl font-heading text-white mb-4">
                    {valor.titulo}
                  </h3>
                  <p className="text-gray-400">
                    {valor.descricao}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Especificações */}
        <section className="bg-ro-dark-lighter rounded-lg p-8">
          <h2 className="text-3xl font-heading text-yellow-500 mb-8 text-center">
            Especificações do Servidor
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <h3 className="text-xl font-heading text-white mb-2">Rates Escolhíveis</h3>
              <p className="text-gray-400">{config.sobre_espec_rates}</p>
            </div>
            <div>
              <h3 className="text-xl font-heading text-white mb-2">Nível Máximo</h3>
              <p className="text-gray-400">{config.sobre_espec_nivel}</p>
            </div>
            <div>
              <h3 className="text-xl font-heading text-white mb-2">Episódios</h3>
              <p className="text-gray-400">{config.sobre_espec_episodios}</p>
            </div>
            <div>
              <h3 className="text-xl font-heading text-white mb-2">PvP</h3>
              <p className="text-gray-400">{config.sobre_espec_pvp}</p>
            </div>
            <div>
              <h3 className="text-xl font-heading text-white mb-2">WoE</h3>
              <p className="text-gray-400">{config.sobre_espec_woe}</p>
            </div>
            <div>
              <h3 className="text-xl font-heading text-white mb-2">Conteúdo Custom</h3>
              <p className="text-gray-400">{config.sobre_espec_custom}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
