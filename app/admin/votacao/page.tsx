'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, Save, Image as ImageIcon, X, Check, Plus, Edit, Trash2 } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface VoteSite {
  id: number;
  name: string;
  url: string;
  logo_url?: string;
  button_text: string;
  reward_points: number;
  cooldown_hours: number;
  order_index: number;
  active: boolean;
}

interface ImagePreview {
  url: string;
  name: string;
  uploading: boolean;
}

export default function VotacaoPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [voteSites, setVoteSites] = useState<VoteSite[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    button_text: 'VOTAR',
    reward_points: 10,
    cooldown_hours: 12,
    order_index: 0,
    active: true,
  });
  const [previews, setPreviews] = useState<Record<number, ImagePreview>>({});
  const [dragActive, setDragActive] = useState<Record<number, boolean>>({});
  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    loadVoteSites();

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

  const loadVoteSites = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/vote-sites');
      const sites = res.data.vote_sites || [];
      setVoteSites(sites);

      // Carregar previews das imagens existentes
      const newPreviews: Record<number, ImagePreview> = {};
      sites.forEach((site: VoteSite) => {
        if (site.logo_url) {
          const imageUrl = site.logo_url;
          const fullUrl = imageUrl.startsWith('http')
            ? imageUrl
            : imageUrl.startsWith('/')
            ? imageUrl
            : `/${imageUrl}`;
          newPreviews[site.id] = {
            url: fullUrl,
            name: imageUrl.split('/').pop() || '',
            uploading: false,
          };
        }
      });
      setPreviews(newPreviews);
    } catch (error) {
      console.error('Erro ao carregar sites de votação:', error);
      toast.error('Erro ao carregar sites de votação');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }));
  };

  const handleDrag = (e: React.DragEvent, siteId: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive((prev) => ({ ...prev, [siteId]: true }));
    } else if (e.type === 'dragleave') {
      setDragActive((prev) => ({ ...prev, [siteId]: false }));
    }
  };

  const handleDrop = async (e: React.DragEvent, siteId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive((prev) => ({ ...prev, [siteId]: false }));

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await uploadImage(files[0], siteId);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, siteId: number) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadImage(files[0], siteId);
    }
  };

  const uploadImage = async (file: File, siteId: number) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione apenas imagens');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    try {
      // Mostrar preview enquanto faz upload
      const previewUrl = URL.createObjectURL(file);
      setPreviews((prev) => ({
        ...prev,
        [siteId]: {
          url: previewUrl,
          name: file.name,
          uploading: true,
        },
      }));

      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'vote-sites');

      const uploadRes = await axios.post('/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const imageUrl = uploadRes.data.url;

      // Atualizar preview com URL real
      setPreviews((prev) => ({
        ...prev,
        [siteId]: {
          url: imageUrl.startsWith('http') ? imageUrl : imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`,
          name: file.name,
          uploading: false,
        },
      }));

      // Se estiver editando, atualizar o site imediatamente
      if (editingId === siteId) {
        await updateVoteSite(siteId, { logo_url: imageUrl });
      }

      toast.success('Imagem enviada com sucesso!');
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      toast.error(error.response?.data?.error || 'Erro ao fazer upload da imagem');
      // Remover preview em caso de erro
      setPreviews((prev) => {
        const newPreviews = { ...prev };
        delete newPreviews[siteId];
        return newPreviews;
      });
    }
  };

  const removeImage = (siteId: number) => {
    setPreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[siteId];
      return newPreviews;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Obter URL da imagem (pode estar em previews[-1] para novo ou previews[editingId] para edição)
      let imageUrl = null;
      if (editingId && previews[editingId]) {
        imageUrl = previews[editingId].url;
      } else if (previews[-1]) {
        imageUrl = previews[-1].url;
      }

      // Preparar dados para envio
      const dataToSend = {
        name: formData.name.trim(),
        url: formData.url.trim(),
        button_text: formData.button_text.trim() || 'VOTAR',
        reward_points: Number(formData.reward_points) || 10,
        cooldown_hours: Number(formData.cooldown_hours) || 12,
        order_index: Number(formData.order_index) || 0,
        active: formData.active !== undefined ? formData.active : true,
        image_url: imageUrl,
      };

      console.log('Enviando dados:', dataToSend);

      if (editingId) {
        await updateVoteSite(editingId, dataToSend);
      } else {
        await createVoteSite(dataToSend);
      }

      resetForm();
      await loadVoteSites();
      toast.success(editingId ? 'Site de votação atualizado!' : 'Site de votação criado!');
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.details || error.message || 'Erro ao salvar site de votação';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const createVoteSite = async (data: any) => {
    await axios.post('/api/admin/vote-sites', data);
  };

  const updateVoteSite = async (id: number, data: any) => {
    await axios.put('/api/admin/vote-sites', { id, ...data });
  };

  const handleEdit = (site: VoteSite) => {
    setEditingId(site.id);
    setFormData({
      name: site.name,
      url: site.url,
      button_text: site.button_text || 'VOTAR',
      reward_points: site.reward_points,
      cooldown_hours: site.cooldown_hours,
      order_index: site.order_index,
      active: site.active,
    });
    // Carregar imagem existente no preview se houver
    if (site.logo_url) {
      const imageUrl = site.logo_url.startsWith('http')
        ? site.logo_url
        : site.logo_url.startsWith('/')
        ? site.logo_url
        : `/${site.logo_url}`;
      setPreviews((prev) => ({
        ...prev,
        [site.id]: {
          url: imageUrl,
          name: 'Imagem existente',
          uploading: false,
        },
      }));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja remover este site de votação?')) {
      return;
    }

    try {
      await axios.delete(`/api/admin/vote-sites?id=${id}`);
      toast.success('Site de votação removido!');
      await loadVoteSites();
    } catch (error: any) {
      console.error('Erro ao remover:', error);
      toast.error(error.response?.data?.error || 'Erro ao remover site de votação');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: '',
      url: '',
      button_text: 'VOTAR',
      reward_points: 10,
      cooldown_hours: 12,
      order_index: 0,
      active: true,
    });
    // Manter previews existentes, apenas remover o preview temporário
    setPreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[-1];
      return newPreviews;
    });
  };

  const ImageUploadArea = ({ siteId }: { siteId: number }) => {
    const preview = previews[siteId];
    const isDragging = dragActive[siteId];
    const site = voteSites.find((s) => s.id === siteId);

    return (
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Imagem do Site de Votação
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
            handleDrag(e, siteId);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrag(e, siteId);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDrag(e, siteId);
          }}
          onDrop={(e) => handleDrop(e, siteId)}
        >
          <input
            ref={(el) => (fileInputRefs.current[siteId] = el)}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelect(e, siteId)}
            className="hidden"
            id={`vote-site-${siteId}-upload`}
          />

          {preview || site?.logo_url ? (
            <div className="space-y-3">
              <div className="relative inline-block">
                <img
                  src={preview?.url || (site?.logo_url?.startsWith('http') ? site.logo_url : site?.logo_url?.startsWith('/') ? site.logo_url : `/${site?.logo_url}`)}
                  alt={site?.name || 'Preview'}
                  className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                />
                {preview?.uploading && (
                  <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                    <div className="text-white text-sm">Enviando...</div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(siteId)}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => fileInputRefs.current[siteId]?.click()}
                className="text-sm text-yellow-500 hover:text-yellow-400"
              >
                Trocar imagem
              </button>
            </div>
          ) : (
            <div className="text-center">
              <label
                htmlFor={`vote-site-${siteId}-upload`}
                className="flex flex-col items-center cursor-pointer"
              >
                <div className="p-4 bg-gray-700 rounded-full mb-3">
                  <ImageIcon className="w-8 h-8 text-gray-400" />
                </div>
                <div className="text-gray-300 mb-1">
                  <span className="text-yellow-500 hover:text-yellow-400">Clique para escolher</span>
                  {' ou arraste a imagem aqui'}
                </div>
                <div className="text-xs text-gray-500">PNG, JPG, GIF até 5MB</div>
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
        <div className="text-gray-400">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Votação & Recompensas</h1>
        <p className="text-gray-400">Gerencie sites de votação e recompensas</p>
      </div>

      {/* Formulário de Criação/Edição */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4">
          {editingId ? 'Editar Site de Votação' : 'Adicionar Novo Site de Votação'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Nome do Site *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                placeholder="Ex: RateMyServer"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                URL de Votação *
              </label>
              <input
                type="url"
                name="url"
                value={formData.url}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                placeholder="https://..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Texto do Botão *
              </label>
              <input
                type="text"
                name="button_text"
                value={formData.button_text}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                placeholder="VOTAR"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Pontos de Recompensa
              </label>
              <input
                type="number"
                name="reward_points"
                value={formData.reward_points}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cooldown (horas)
              </label>
              <input
                type="number"
                name="cooldown_hours"
                value={formData.cooldown_hours}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Ordem de Exibição
              </label>
              <input
                type="number"
                name="order_index"
                value={formData.order_index}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                min="0"
              />
            </div>
          </div>

          {/* Upload de Imagem - Mostrar sempre, mas só salvar quando editar */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Imagem do Site de Votação
            </label>
            <div
              className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                dragActive[-1] || false
                  ? 'border-yellow-500 bg-yellow-500/10'
                  : 'border-gray-600 hover:border-gray-500'
              }`}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragActive((prev) => ({ ...prev, [-1]: true }));
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragActive((prev) => ({ ...prev, [-1]: false }));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragActive((prev) => ({ ...prev, [-1]: true }));
              }}
              onDrop={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragActive((prev) => ({ ...prev, [-1]: false }));
                const files = e.dataTransfer.files;
                if (files && files.length > 0) {
                  // Se estiver editando, fazer upload imediatamente
                  if (editingId) {
                    await uploadImage(files[0], editingId);
                  } else {
                    // Se não estiver editando, fazer upload e salvar URL temporariamente
                    await uploadImage(files[0], -1);
                  }
                }
              }}
            >
              <input
                ref={(el) => (fileInputRefs.current[-1] = el)}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) {
                    if (editingId) {
                      await uploadImage(files[0], editingId);
                    } else {
                      await uploadImage(files[0], -1);
                    }
                  }
                }}
                className="hidden"
                id="vote-site-new-upload"
              />

              {(previews[-1] || (editingId && previews[editingId])) ? (
                <div className="space-y-3">
                  <div className="relative inline-block">
                    <img
                      src={previews[-1]?.url || (editingId ? previews[editingId]?.url : '')}
                      alt="Preview"
                      className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                    />
                    {(previews[-1]?.uploading || (editingId && previews[editingId]?.uploading)) && (
                      <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                        <div className="text-white text-sm">Enviando...</div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (editingId) {
                          removeImage(editingId);
                        } else {
                          removeImage(-1);
                        }
                      }}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRefs.current[-1]?.click()}
                    className="text-sm text-yellow-500 hover:text-yellow-400"
                  >
                    Trocar imagem
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <label
                    htmlFor="vote-site-new-upload"
                    className="flex flex-col items-center cursor-pointer"
                  >
                    <div className="p-4 bg-gray-700 rounded-full mb-3">
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                    </div>
                    <div className="text-gray-300 mb-1">
                      <span className="text-yellow-500 hover:text-yellow-400">Clique para escolher</span>
                      {' ou arraste a imagem aqui'}
                    </div>
                    <div className="text-xs text-gray-500">PNG, JPG, GIF até 5MB</div>
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              name="active"
              checked={formData.active}
              onChange={handleChange}
              className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500"
            />
            <label className="ml-2 text-sm text-gray-300">Ativo</label>
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={saving}
              className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Criar'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Lista de Sites de Votação */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h2 className="text-xl font-bold text-white mb-4">Sites de Votação</h2>
        {voteSites.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>Nenhum site de votação cadastrado</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {voteSites.map((site) => (
              <div
                key={site.id}
                className="bg-gray-700 rounded-lg p-4 border border-gray-600 hover:border-yellow-500 transition-colors"
              >
                {/* Imagem */}
                {site.logo_url && (
                  <div className="mb-4">
                    <img
                      src={site.logo_url.startsWith('http') ? site.logo_url : site.logo_url.startsWith('/') ? site.logo_url : `/${site.logo_url}`}
                      alt={site.name}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  </div>
                )}

                {/* Texto do Botão */}
                <div className="mb-4 text-center">
                  <div className="inline-block bg-yellow-500 text-black font-bold py-2 px-6 rounded-lg">
                    {site.button_text || 'VOTAR'}
                  </div>
                </div>

                {/* Informações */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Nome:</span>
                    <span className="text-white font-medium">{site.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Pontos:</span>
                    <span className="text-yellow-500 font-medium">{site.reward_points}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Cooldown:</span>
                    <span className="text-white font-medium">{site.cooldown_hours}h</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className={site.active ? 'text-green-500' : 'text-red-500'}>
                      {site.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(site)}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => handleDelete(site.id)}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
