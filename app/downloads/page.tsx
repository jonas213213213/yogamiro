'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface DownloadsConfig {
  downloads_titulo: string;
  downloads_instrucao_texto: string;
  downloads_link1_nome: string;
  downloads_link1_url: string;
  downloads_link2_nome: string;
  downloads_link2_url: string;
  downloads_link3_nome: string;
  downloads_link3_url: string;
  downloads_instrucao1: string;
  downloads_instrucao2: string;
  downloads_instrucao3: string;
  downloads_instrucao4: string;
  downloads_instrucao_final: string;
  downloads_imagem_personagem: string;
  downloads_cor_fundo: string;
  downloads_imagem_fundo: string;
  downloads_cor_caixa_links: string;
}

export default function DownloadsPage() {
  const [config, setConfig] = useState<DownloadsConfig>({
    downloads_titulo: 'Informações de Download',
    downloads_instrucao_texto: 'Ao baixar o arquivo RagnaTrue.zip, siga as instruções abaixo',
    downloads_link1_nome: 'Servidor Google Drive',
    downloads_link1_url: '#',
    downloads_link2_nome: 'Servidor MediaFire',
    downloads_link2_url: '#',
    downloads_link3_nome: 'Servidor Mega',
    downloads_link3_url: '#',
    downloads_instrucao1: 'Ao baixar o arquivo RagnaTrue.zip, localize-o na sua pasta de downloads.',
    downloads_instrucao2: 'Extraia o conteúdo para a pasta de sua preferência.',
    downloads_instrucao3: 'Abra o arquivo Atualizador RagnaTrue ABRA COMO ADMINISTRADOR.',
    downloads_instrucao4: 'Aguarde a atualização finalizar e inicie o jogo.',
    downloads_instrucao_final: 'Aproveite tudo que o RagnaTrue tem a oferecer!',
    downloads_imagem_personagem: '',
    downloads_cor_fundo: '#6b21a8',
    downloads_imagem_fundo: '',
    downloads_cor_caixa_links: '#7c3aed',
  });

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/admin/downloads');
      if (res.ok) {
        const data = await res.json();
        if (data.downloads) {
          setConfig((prev) => ({ ...prev, ...data.downloads }));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar configurações da página Downloads:', error);
    }
  };

  const downloadLinks = [
    {
      id: 1,
      name: config.downloads_link1_nome,
      url: config.downloads_link1_url,
    },
    {
      id: 2,
      name: config.downloads_link2_nome,
      url: config.downloads_link2_url,
    },
    {
      id: 3,
      name: config.downloads_link3_nome,
      url: config.downloads_link3_url,
    },
  ];

  const instrucoes = [
    config.downloads_instrucao1,
    config.downloads_instrucao2,
    config.downloads_instrucao3,
    config.downloads_instrucao4,
  ];

  // Função para ajustar o brilho de uma cor hex
  const adjustBrightness = (hex: string, percent: number): string => {
    // Remove o # se existir
    const cleanHex = hex.replace('#', '');
    
    // Converte para RGB
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    
    // Ajusta o brilho
    const newR = Math.max(0, Math.min(255, r + percent));
    const newG = Math.max(0, Math.min(255, g + percent));
    const newB = Math.max(0, Math.min(255, b + percent));
    
    // Converte de volta para hex
    const toHex = (n: number) => {
      const hex = n.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(newR)}${toHex(newG)}${toHex(newB)}`;
  };

  const backgroundStyle: React.CSSProperties = {
    backgroundColor: config.downloads_cor_fundo || '#6b21a8',
  };

  if (config.downloads_imagem_fundo) {
    const imageUrl = config.downloads_imagem_fundo.startsWith('http') 
      ? config.downloads_imagem_fundo 
      : config.downloads_imagem_fundo.startsWith('/') 
        ? config.downloads_imagem_fundo 
        : `/${config.downloads_imagem_fundo}`;
    backgroundStyle.backgroundImage = `url(${imageUrl})`;
    backgroundStyle.backgroundSize = 'cover';
    backgroundStyle.backgroundPosition = 'center';
    backgroundStyle.backgroundRepeat = 'no-repeat';
  }

  return (
    <div className="min-h-screen py-12 relative" style={backgroundStyle}>
      {config.downloads_imagem_fundo && (
        <div className="absolute inset-0 bg-black/40" />
      )}
      <div className="container mx-auto px-4 relative z-10">
        {/* Título Principal */}
        <div className="text-center mb-12">
          <h1 
            className="text-5xl md:text-6xl font-heading text-white mb-4" 
            style={{ 
              fontFamily: 'Arial, sans-serif', 
              fontWeight: 'bold', 
              textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
              WebkitTextStroke: '1px rgba(0,0,0,0.3)'
            }}
          >
            {config.downloads_titulo}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
          {/* Lado Esquerdo - Conteúdo */}
          <div className="space-y-8">
            {/* Seção de Links de Download */}
            <div 
              className="backdrop-blur-sm rounded-lg p-6 border"
              style={{
                backgroundColor: `${config.downloads_cor_caixa_links || '#7c3aed'}CC`,
                borderColor: `${config.downloads_cor_caixa_links || '#7c3aed'}B3`,
              }}
            >
              <h2 className="text-2xl font-heading text-white mb-4">
                Escolha o site para fazer o download
              </h2>
              <p className="text-gray-300 mb-6">
                {config.downloads_instrucao_texto}
              </p>

              <div className="space-y-4">
                {downloadLinks.map((link) => {
                  const boxColor = config.downloads_cor_caixa_links || '#7c3aed';
                  const darkerColor = adjustBrightness(boxColor, -20);
                  return (
                    <div
                      key={link.id}
                      className="rounded-lg p-4 border flex items-center justify-between transition-colors"
                      style={{
                        backgroundColor: `${boxColor}80`,
                        borderColor: `${boxColor}99`,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = `${boxColor}AA`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = `${boxColor}80`;
                      }}
                    >
                      <div className="flex items-center space-x-4">
                        <span className="text-white font-semibold">Link Full</span>
                        <span className="text-gray-300">#{link.id} - {link.name}</span>
                      </div>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white px-6 py-2 rounded-lg font-medium transition-colors"
                        style={{
                          backgroundColor: darkerColor,
                        }}
                        onClick={async () => {
                          // Registrar download
                          try {
                            await fetch('/api/analytics/download', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                download_link: link.url,
                                download_name: link.name,
                              }),
                            });
                          } catch (error) {
                            console.error('Erro ao registrar download:', error);
                          }
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = adjustBrightness(darkerColor, -10);
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = darkerColor;
                        }}
                      >
                        Baixar
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Instruções de Instalação */}
            <div 
              className="backdrop-blur-sm rounded-lg p-6 border"
              style={{
                backgroundColor: `${config.downloads_cor_caixa_links || '#7c3aed'}CC`,
                borderColor: `${config.downloads_cor_caixa_links || '#7c3aed'}B3`,
              }}
            >
              <h2 className="text-2xl font-heading text-white mb-6">
                Instruções de Instalação
              </h2>
              <ol className="space-y-4 text-gray-300">
                {instrucoes.map((instrucao, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-yellow-400 font-bold mr-3">{index + 1}.</span>
                    <span dangerouslySetInnerHTML={{ __html: instrucao.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>') }} />
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-gray-300 italic">
                {config.downloads_instrucao_final}
              </p>
            </div>
          </div>

          {/* Lado Direito - Personagem */}
          <div className="flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-md">
              {config.downloads_imagem_personagem ? (
                <div className="relative w-full h-[500px] rounded-lg overflow-hidden">
                  <img
                    src={config.downloads_imagem_personagem.startsWith('http') 
                      ? config.downloads_imagem_personagem 
                      : config.downloads_imagem_personagem.startsWith('/') 
                        ? config.downloads_imagem_personagem 
                        : `/${config.downloads_imagem_personagem}`}
                    alt="Personagem"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="bg-purple-700/30 rounded-lg p-8 border border-purple-600 flex items-center justify-center min-h-[500px]">
                  <div className="text-center text-gray-400">
                    <Download className="w-24 h-24 mx-auto mb-4 opacity-50" />
                    <p className="text-sm">Imagem do personagem</p>
                    <p className="text-xs mt-2">(Adicione a imagem no painel admin)</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
