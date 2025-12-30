'use client';

import { useState, useEffect, useRef } from 'react';
import { Save, Upload, X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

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

export default function DownloadsConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [dragActive, setDragActive] = useState<Record<string, boolean>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [config, setConfig] = useState<DownloadsConfig>({
    downloads_titulo: '',
    downloads_instrucao_texto: '',
    downloads_link1_nome: '',
    downloads_link1_url: '',
    downloads_link2_nome: '',
    downloads_link2_url: '',
    downloads_link3_nome: '',
    downloads_link3_url: '',
    downloads_instrucao1: '',
    downloads_instrucao2: '',
    downloads_instrucao3: '',
    downloads_instrucao4: '',
    downloads_instrucao_final: '',
    downloads_imagem_personagem: '',
    downloads_cor_fundo: '#6b21a8',
    downloads_imagem_fundo: '',
    downloads_cor_caixa_links: '#7c3aed',
  });

  useEffect(() => {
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

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/downloads');
      if (res.data.downloads) {
        setConfig((prev) => ({ ...prev, ...res.data.downloads }));
      }
    } catch (error: any) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: keyof DownloadsConfig, value: string) => {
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
      formData.append('folder', 'downloads');

      const res = await axios.post('/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.url) {
        handleChange(field as keyof DownloadsConfig, res.data.url);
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

  const handleSave = async () => {
    try {
      setSaving(true);
      await axios.post('/api/admin/downloads', { downloads: config });
      toast.success('Configurações salvas com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar configurações:', error);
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
        <h1 className="text-3xl font-heading text-white">Configurações da Página Downloads</h1>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 bg-yellow-500 hover:bg-yellow-600 text-black px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Salvando...' : 'Salvar'}</span>
        </button>
      </div>

      <div className="bg-gray-800 rounded-lg p-6 space-y-6">
        {/* Título */}
        <section>
          <h2 className="text-2xl font-heading text-yellow-500 mb-4">Título Principal</h2>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Título
            </label>
            <input
              type="text"
              value={config.downloads_titulo}
              onChange={(e) => handleChange('downloads_titulo', e.target.value)}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
              placeholder="Informações de Download"
            />
          </div>
        </section>

        {/* Links de Download */}
        <section>
          <h2 className="text-2xl font-heading text-yellow-500 mb-4">Links de Download</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Texto de Instrução
            </label>
            <input
              type="text"
              value={config.downloads_instrucao_texto}
              onChange={(e) => handleChange('downloads_instrucao_texto', e.target.value)}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
              placeholder="Ao baixar o arquivo RagnaTrue.zip, siga as instruções abaixo"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Cor da Caixa de Links
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="color"
                value={config.downloads_cor_caixa_links}
                onChange={(e) => handleChange('downloads_cor_caixa_links', e.target.value)}
                className="w-20 h-10 rounded border border-gray-600 cursor-pointer"
              />
              <input
                type="text"
                value={config.downloads_cor_caixa_links}
                onChange={(e) => handleChange('downloads_cor_caixa_links', e.target.value)}
                className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                placeholder="#7c3aed"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((num) => (
              <div key={num} className="bg-gray-700 p-4 rounded-lg space-y-3">
                <h3 className="text-lg font-heading text-yellow-500">Link {num}</h3>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Nome do Servidor
                  </label>
                  <input
                    type="text"
                    value={config[`downloads_link${num}_nome` as keyof DownloadsConfig] as string}
                    onChange={(e) => handleChange(`downloads_link${num}_nome` as keyof DownloadsConfig, e.target.value)}
                    className="w-full bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:border-yellow-500 focus:outline-none"
                    placeholder={`Servidor ${num === 1 ? 'Google Drive' : num === 2 ? 'MediaFire' : 'Mega'}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    URL do Link
                  </label>
                  <input
                    type="url"
                    value={config[`downloads_link${num}_url` as keyof DownloadsConfig] as string}
                    onChange={(e) => handleChange(`downloads_link${num}_url` as keyof DownloadsConfig, e.target.value)}
                    className="w-full bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:border-yellow-500 focus:outline-none"
                    placeholder="https://..."
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Instruções de Instalação */}
        <section>
          <h2 className="text-2xl font-heading text-yellow-500 mb-4">Instruções de Instalação</h2>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((num) => (
              <div key={num}>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Instrução {num}
                </label>
                <textarea
                  value={config[`downloads_instrucao${num}` as keyof DownloadsConfig] as string}
                  onChange={(e) => handleChange(`downloads_instrucao${num}` as keyof DownloadsConfig, e.target.value)}
                  rows={2}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder={`Instrução ${num}...`}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Use <strong>**texto**</strong> para deixar em negrito
                </p>
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Texto Final
              </label>
              <input
                type="text"
                value={config.downloads_instrucao_final}
                onChange={(e) => handleChange('downloads_instrucao_final', e.target.value)}
                className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                placeholder="Aproveite tudo que o RagnaTrue tem a oferecer!"
              />
            </div>
          </div>
        </section>

        {/* Configurações de Fundo */}
        <section>
          <h2 className="text-2xl font-heading text-yellow-500 mb-4">Fundo da Página</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cor de Fundo
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="color"
                  value={config.downloads_cor_fundo}
                  onChange={(e) => handleChange('downloads_cor_fundo', e.target.value)}
                  className="w-20 h-10 rounded border border-gray-600 cursor-pointer"
                />
                <input
                  type="text"
                  value={config.downloads_cor_fundo}
                  onChange={(e) => handleChange('downloads_cor_fundo', e.target.value)}
                  className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="#6b21a8"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Imagem de Fundo (opcional)
              </label>
              <div
                className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                  dragActive['downloads_imagem_fundo']
                    ? 'border-yellow-500 bg-yellow-500/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'downloads_imagem_fundo');
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'downloads_imagem_fundo');
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrag(e, 'downloads_imagem_fundo');
                }}
                onDrop={(e) => handleDrop(e, 'downloads_imagem_fundo')}
              >
                <input
                  ref={(el) => { fileInputRefs.current['downloads_imagem_fundo'] = el; }}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'downloads_imagem_fundo')}
                  className="hidden"
                  id="downloads_imagem_fundo-upload"
                />
                {config.downloads_imagem_fundo ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img
                        src={config.downloads_imagem_fundo.startsWith('http') 
                          ? config.downloads_imagem_fundo 
                          : config.downloads_imagem_fundo.startsWith('/') 
                            ? config.downloads_imagem_fundo 
                            : `/${config.downloads_imagem_fundo}`}
                        alt="Preview"
                        className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                      />
                      {uploading['downloads_imagem_fundo'] && (
                        <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                          <div className="text-white text-sm">Enviando...</div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleChange('downloads_imagem_fundo', '')}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-gray-400 text-sm mb-2">
                      Arraste uma imagem aqui ou clique para selecionar
                    </p>
                    <label
                      htmlFor="downloads_imagem_fundo-upload"
                      className="inline-flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
                    >
                      <Upload className="w-5 h-5" />
                      <span>{uploading['downloads_imagem_fundo'] ? 'Enviando...' : 'Escolher Imagem'}</span>
                    </label>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ou cole a URL da imagem
                </label>
                <input
                  type="url"
                  value={config.downloads_imagem_fundo}
                  onChange={(e) => handleChange('downloads_imagem_fundo', e.target.value)}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>
        </section>

        {/* Imagem do Personagem */}
        <section>
          <h2 className="text-2xl font-heading text-yellow-500 mb-4">Imagem do Personagem</h2>
          <div className="space-y-4">
            <div
              className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                dragActive['downloads_imagem_personagem']
                  ? 'border-yellow-500 bg-yellow-500/10'
                  : 'border-gray-600 hover:border-gray-500'
              }`}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDrag(e, 'downloads_imagem_personagem');
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDrag(e, 'downloads_imagem_personagem');
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDrag(e, 'downloads_imagem_personagem');
              }}
              onDrop={(e) => handleDrop(e, 'downloads_imagem_personagem')}
            >
              <input
                  ref={(el) => { fileInputRefs.current['downloads_imagem_personagem'] = el; }}
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'downloads_imagem_personagem')}
                className="hidden"
                id="downloads_imagem_personagem-upload"
              />
              {config.downloads_imagem_personagem ? (
                <div className="space-y-3">
                  <div className="relative inline-block">
                    <img
                      src={config.downloads_imagem_personagem.startsWith('http') 
                        ? config.downloads_imagem_personagem 
                        : config.downloads_imagem_personagem.startsWith('/') 
                          ? config.downloads_imagem_personagem 
                          : `/${config.downloads_imagem_personagem}`}
                      alt="Preview"
                      className="max-w-full h-auto max-h-64 rounded-lg border border-gray-600"
                    />
                    {uploading['downloads_imagem_personagem'] && (
                      <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                        <div className="text-white text-sm">Enviando...</div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleChange('downloads_imagem_personagem', '')}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <Upload className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                  <p className="text-gray-400 text-sm mb-2">
                    Arraste uma imagem aqui ou clique para selecionar
                  </p>
                  <label
                    htmlFor="downloads_imagem_personagem-upload"
                    className="inline-flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    <span>{uploading['downloads_imagem_personagem'] ? 'Enviando...' : 'Escolher Imagem'}</span>
                  </label>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Ou cole a URL da imagem
              </label>
              <input
                type="url"
                value={config.downloads_imagem_personagem}
                onChange={(e) => handleChange('downloads_imagem_personagem', e.target.value)}
                className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
                placeholder="https://..."
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

