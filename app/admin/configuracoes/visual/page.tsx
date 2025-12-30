'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, Save, Image as ImageIcon, X, Check } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface ImagePreview {
  url: string;
  name: string;
  uploading: boolean;
}

export default function VisualConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nome: 'YogamiRO',
    descricao: 'Servidor de Ragnarok Online com sistema único de rates escolhíveis',
    favicon: '',
    logo_branca: '',
    logo_escura: '',
    imagem_loading: '',
    imagem_hero: '',
    imagem_hero_direita: '',
    imagem_cursor: '',
    imagem_fundo_login: '',
    imagem_fundo_cadastro: '',
    cor_primaria: '#1e40af',
    cor_secundaria: '#fbbf24',
    cor_fundo_noticias: '#1e293b',
    cor_login_hero: '#1e293b',
    header_opacidade: '100',
  });

  const [previews, setPreviews] = useState<Record<string, ImagePreview>>({});
  const [dragActive, setDragActive] = useState<Record<string, boolean>>({});

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    loadSettings();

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

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/settings?group=visual');
      if (res.data.settings) {
        const settings = res.data.settings;
        setFormData(prev => ({ ...prev, ...settings }));
        
        // Carregar previews das imagens existentes
        const newPreviews: Record<string, ImagePreview> = {};
        ['favicon', 'logo_branca', 'logo_escura', 'imagem_loading', 'imagem_hero', 'imagem_hero_direita', 'imagem_cursor', 'imagem_fundo_login', 'imagem_fundo_cadastro'].forEach((key) => {
          if (settings[key]) {
            const imageUrl = settings[key];
            // Se não começar com http, assumir que é caminho relativo
            const fullUrl = imageUrl.startsWith('http') 
              ? imageUrl 
              : imageUrl.startsWith('/') 
                ? imageUrl 
                : `/${imageUrl}`;
            newPreviews[key] = {
              url: fullUrl,
              name: imageUrl.split('/').pop() || '',
              uploading: false,
            };
          }
        });
        setPreviews(newPreviews);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const uploadFile = async (file: File, field: string) => {
    // Validação específica para cursor
    if (field === 'imagem_cursor') {
      const allowedTypes = ['image/png', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'];
      const allowedExtensions = ['.png', '.svg', '.cur', '.ico'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      const isValidType = file.type.startsWith('image/') && (
        allowedTypes.includes(file.type) || 
        allowedExtensions.includes(fileExtension)
      );
      
      if (!isValidType) {
        toast.error('Formato inválido para cursor. Use PNG, SVG, CUR ou ICO');
        return;
      }
      
      // Validar tamanho do arquivo (máximo 2MB para cursor)
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Máximo 2MB para cursor');
        return;
      }
      
      // Validar dimensões da imagem (apenas para PNG)
      if (file.type === 'image/png' || fileExtension === '.png') {
        try {
          const img = new Image();
          const objectUrl = URL.createObjectURL(file);
          
          await new Promise((resolve, reject) => {
            img.onload = () => {
              URL.revokeObjectURL(objectUrl);
              const width = img.width;
              const height = img.height;
              
              // Validar dimensões (32x32 a 128x128)
              if (width < 16 || width > 128 || height < 16 || height > 128) {
                reject(new Error('Dimensões inválidas. Use imagens entre 16x16 e 128x128 pixels'));
              } else if (width !== height) {
                // Aviso se não for quadrada (mas permite)
                console.warn(`Cursor não é quadrado: ${width}x${height}. Recomendado: 32x32 ou 64x64`);
              }
              resolve(true);
            };
            img.onerror = () => {
              URL.revokeObjectURL(objectUrl);
              reject(new Error('Erro ao carregar imagem'));
            };
            img.src = objectUrl;
          });
        } catch (error: any) {
          toast.error(error.message || 'Erro ao validar imagem do cursor');
          return;
        }
      }
    } else {
      // Validação padrão para outras imagens
      if (!file.type.startsWith('image/')) {
        toast.error('Apenas imagens são permitidas');
        return;
      }
    }

    // Atualizar preview imediatamente
    const previewUrl = URL.createObjectURL(file);
    setPreviews(prev => ({
      ...prev,
      [field]: {
        url: previewUrl,
        name: file.name,
        uploading: true,
      },
    }));

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('folder', 'visual');

      // Axios automaticamente define Content-Type com boundary para FormData
      const uploadRes = await axios.post('/api/admin/upload', uploadFormData, {
        withCredentials: true,
        timeout: 30000, // 30 segundos
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`Upload progress: ${percentCompleted}%`);
          }
        },
      });

      if (!uploadRes.data || !uploadRes.data.url) {
        throw new Error('Resposta inválida do servidor');
      }

      const fileUrl = uploadRes.data.url;
      
      // Limpar URL do objeto temporário
      URL.revokeObjectURL(previewUrl);
      
      // Atualizar formData com a URL
      setFormData(prev => ({
        ...prev,
        [field]: fileUrl,
      }));

      // Atualizar preview com URL real
      setPreviews(prev => ({
        ...prev,
        [field]: {
          url: fileUrl,
          name: file.name,
          uploading: false,
        },
      }));

      toast.success('Imagem enviada com sucesso!');
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      
      // Limpar URL do objeto temporário em caso de erro
      URL.revokeObjectURL(previewUrl);
      
      const errorMessage = error.response?.data?.error 
        || error.response?.data?.details 
        || error.message 
        || 'Erro ao fazer upload da imagem';
      
      toast.error(errorMessage);
      
      // Remover preview em caso de erro
      setPreviews(prev => {
        const newPreviews = { ...prev };
        delete newPreviews[field];
        return newPreviews;
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file, field);
    }
  };

  const handleDrag = (e: React.DragEvent, field: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Verificar se é um arquivo sendo arrastado
    if (e.dataTransfer.types.includes('Files')) {
      if (e.type === 'dragenter' || e.type === 'dragover') {
        setDragActive(prev => ({ ...prev, [field]: true }));
      } else if (e.type === 'dragleave') {
        // Só desativar se realmente saiu da área (não apenas passou por um filho)
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;
        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
          setDragActive(prev => ({ ...prev, [field]: false }));
        }
      }
    }
  };

  const handleDrop = (e: React.DragEvent, field: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    
    setDragActive(prev => ({ ...prev, [field]: false }));

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        uploadFile(file, field);
      } else {
        toast.error('Por favor, arraste apenas imagens');
      }
    }
  };

  const removeImage = (field: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: '',
    }));
    setPreviews(prev => {
      const newPreviews = { ...prev };
      delete newPreviews[field];
      return newPreviews;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await axios.post('/api/admin/settings', {
        settings: formData,
        group: 'visual'
      });
      
      // Atualizar cache do cliente imediatamente
      try {
        const { settingsCache } = await import('@/lib/settings-cache-client');
        settingsCache.set('visual', formData, 10 * 60 * 1000);
      } catch (error) {
        console.error('Erro ao atualizar cache:', error);
      }
      
      // Disparar eventos para atualizar componentes
      window.dispatchEvent(new CustomEvent('visual-settings-updated', { detail: formData }));
      window.dispatchEvent(new CustomEvent('visual-updated', { detail: formData }));
      
      toast.success('Configurações salvas com sucesso!');
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Erro ao salvar configurações.';
      toast.error(`Erro: ${errorMsg}`);
    } finally {
      setSaving(false);
    }
  };

  const ImageUploadArea = ({ 
    field, 
    label, 
    description 
  }: { 
    field: string; 
    label: string; 
    description?: string;
  }) => {
    const preview = previews[field];
    const isDragging = dragActive[field];

    return (
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          {label}
          {description && (
            <span className="text-gray-500 text-xs ml-2">({description})</span>
          )}
        </label>
        
        <div
          className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
            isDragging
              ? 'border-yellow-500 bg-yellow-500/10'
              : 'border-gray-600 hover:border-gray-500'
          }`}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrag(e, field);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrag(e, field);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrag(e, field);
          }}
          onDrop={(e) => handleDrop(e, field)}
        >
          <input
            ref={(el) => (fileInputRefs.current[field] = el)}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelect(e, field)}
            className="hidden"
            id={`${field}-upload`}
          />

          {preview ? (
            <div className="space-y-3">
              <div className="relative inline-block">
                <img
                  src={preview.url}
                  alt={preview.name}
                  className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                />
                {preview.uploading && (
                  <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                    <div className="text-white text-sm">Enviando...</div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(field)}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <Check className="w-4 h-4 text-green-500" />
                <span>{preview.name}</span>
              </div>
              <button
                type="button"
                onClick={() => fileInputRefs.current[field]?.click()}
                className="text-sm text-yellow-500 hover:text-yellow-400"
              >
                Trocar imagem
              </button>
            </div>
          ) : (
            <div className="text-center">
              <label
                htmlFor={`${field}-upload`}
                className="flex flex-col items-center cursor-pointer"
              >
                <div className="p-4 bg-gray-700 rounded-full mb-3">
                  <ImageIcon className="w-8 h-8 text-gray-400" />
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
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Carregando configurações...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Visual & Textos</h1>
        <p className="text-gray-400">Ajuste o visual da plataforma</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg p-6 border border-gray-700 space-y-6">
        {/* Nome */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Nome *
          </label>
          <input
            type="text"
            name="nome"
            value={formData.nome}
            onChange={handleChange}
            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
            required
          />
        </div>

        {/* Descrição */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Descrição
          </label>
          <textarea
            name="descricao"
            value={formData.descricao}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
          />
        </div>

        {/* Favicon */}
        <ImageUploadArea
          field="favicon"
          label="Favicon"
          description="Ícone do site (recomendado: 32x32 ou 64x64)"
        />

        {/* Logo Branca */}
        <ImageUploadArea
          field="logo_branca"
          label="Logo Branca"
          description="Tamanho recomendado: 650px X 200px"
        />

        {/* Logo Escura */}
        <ImageUploadArea
          field="logo_escura"
          label="Logo Escura"
          description="Tamanho recomendado: 650px X 200px"
        />

        {/* Imagem do Loading */}
        <ImageUploadArea
          field="imagem_loading"
          label="Imagem do Loading"
          description="Imagem exibida durante o carregamento"
        />

        {/* Imagem de Fundo do Hero */}
        <ImageUploadArea
          field="imagem_hero"
          label="Imagem de Fundo do Hero"
          description="Imagem de fundo da seção principal (recomendado: 1920x1080 ou maior)"
        />

        {/* Imagem do Lado Direito do Hero */}
        <ImageUploadArea
          field="imagem_hero_direita"
          label="Imagem do Lado Direito do Hero"
          description="Imagem decorativa do lado direito do Hero (opcional)"
        />

        {/* Imagem de Fundo da Página de Login */}
        <ImageUploadArea
          field="imagem_fundo_login"
          label="Imagem de Fundo da Página de Login"
          description="Imagem de fundo da página de login (recomendado: 1920x1080 ou maior)"
        />

        {/* Imagem de Fundo da Página de Cadastro */}
        <ImageUploadArea
          field="imagem_fundo_cadastro"
          label="Imagem de Fundo da Página de Cadastro"
          description="Imagem de fundo da página de cadastro (recomendado: 1920x1080 ou maior)"
        />

        {/* Cores */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Cor Primária
            </label>
            <input
              type="color"
              name="cor_primaria"
              value={formData.cor_primaria}
              onChange={handleChange}
              className="w-full h-10 rounded-lg border border-gray-600 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Cor Secundária
            </label>
            <input
              type="color"
              name="cor_secundaria"
              value={formData.cor_secundaria}
              onChange={handleChange}
              className="w-full h-10 rounded-lg border border-gray-600 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Cor de Fundo das Notícias
            </label>
            <input
              type="color"
              name="cor_fundo_noticias"
              value={formData.cor_fundo_noticias}
              onChange={handleChange}
              className="w-full h-10 rounded-lg border border-gray-600 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Cor do Login do Hero
            </label>
            <input
              type="color"
              name="cor_login_hero"
              value={formData.cor_login_hero}
              onChange={handleChange}
              className="w-full h-10 rounded-lg border border-gray-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Opacidade do Header */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Opacidade do Header (%)
          </label>
          <div className="flex items-center space-x-4">
            <input
              type="range"
              name="header_opacidade"
              min="0"
              max="100"
              value={formData.header_opacidade}
              onChange={handleChange}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-gray-300 font-medium w-16 text-right">
              {formData.header_opacidade}%
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            0% = Totalmente transparente | 100% = Totalmente opaco
          </p>
        </div>

        {/* Imagem do Cursor */}
        <ImageUploadArea
          field="imagem_cursor"
          label="Imagem do Cursor do Mouse"
          description="Formatos: PNG, SVG, CUR ou ICO. Tamanho recomendado: 32x32 ou 64x64 pixels. Máximo 2MB. A imagem será aplicada em todo o site."
        />

        {/* Botão Salvar */}
        <div className="flex justify-end pt-4 border-t border-gray-700">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-2 bg-yellow-500 text-gray-900 font-medium rounded-lg hover:bg-yellow-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
