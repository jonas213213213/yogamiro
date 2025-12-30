'use client';

import { useState, useEffect, useRef } from 'react';
import { Save, Plus, Edit, Trash2, Image as ImageIcon, X, Check } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface ShopItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  active: boolean;
  featured: boolean;
  created_at: string;
}

interface ImagePreview {
  url: string;
  name: string;
  uploading: boolean;
}

export default function LojaPage() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'geral',
    image: '',
    active: true,
    featured: false,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [imagePreview, setImagePreview] = useState<ImagePreview | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadItems();
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('action') === 'new') {
      setShowForm(true);
    }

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

  const loadItems = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/shop');
      setItems(res.data.items || []);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
      toast.error('Erro ao carregar itens');
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview({
      url: previewUrl,
      name: file.name,
      uploading: true,
    });

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('folder', 'shop');

      const uploadRes = await axios.post('/api/admin/upload', uploadFormData, {
        withCredentials: true,
        timeout: 30000,
      });

      const fileUrl = uploadRes.data.url;
      URL.revokeObjectURL(previewUrl);

      setFormData(prev => ({ ...prev, image: fileUrl }));
      setImagePreview({
        url: fileUrl,
        name: file.name,
        uploading: false,
      });

      toast.success('Imagem enviada com sucesso!');
    } catch (error: any) {
      URL.revokeObjectURL(previewUrl);
      toast.error(error.response?.data?.error || 'Erro ao fazer upload da imagem');
      setImagePreview(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadImage(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes('Files')) {
      if (e.type === 'dragenter' || e.type === 'dragover') {
        setDragActive(true);
      } else if (e.type === 'dragleave') {
        setDragActive(false);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        uploadImage(file);
      } else {
        toast.error('Por favor, arraste apenas imagens');
      }
    }
  };

  const removeImage = () => {
    setFormData(prev => ({ ...prev, image: '' }));
    setImagePreview(null);
  };

  const handleEdit = (item: ShopItem) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category: item.category,
      image: item.image || '',
      active: item.active,
      featured: item.featured,
    });
    if (item.image) {
      setImagePreview({
        url: item.image,
        name: item.image.split('/').pop() || '',
        uploading: false,
      });
    }
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) {
      return;
    }

    try {
      await axios.delete(`/api/admin/shop?id=${id}`);
      toast.success('Item excluído com sucesso!');
      loadItems();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao excluir item');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await axios.put('/api/admin/shop', {
          ...formData,
          id: editingId,
          price: parseFloat(formData.price),
        });
        toast.success('Item atualizado com sucesso!');
      } else {
        await axios.post('/api/admin/shop', {
          ...formData,
          price: parseFloat(formData.price),
        });
        toast.success('Item adicionado com sucesso!');
      }
      
      setFormData({
        name: '',
        description: '',
        price: '',
        category: 'geral',
        image: '',
        active: true,
        featured: false,
      });
      setImagePreview(null);
      setEditingId(null);
      setShowForm(false);
      loadItems();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao salvar item');
    } finally {
      setSaving(false);
    }
  };

  const cancelForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'geral',
      image: '',
      active: true,
      featured: false,
    });
    setImagePreview(null);
    setEditingId(null);
    setShowForm(false);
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
          <h1 className="text-3xl font-bold text-white mb-2">Loja Virtual</h1>
          <p className="text-gray-400">Gerencie itens da loja virtual</p>
        </div>
        <button
          onClick={() => {
            cancelForm();
            setShowForm(true);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-yellow-500 text-gray-900 font-medium rounded-lg hover:bg-yellow-400 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Adicionar Item</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-4">
            {editingId ? 'Editar Item' : 'Adicionar Novo Item'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Nome do Item *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Descrição *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Preço (Cash) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Categoria</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
                >
                  <option value="geral">Geral</option>
                  <option value="equipamentos">Equipamentos</option>
                  <option value="consumiveis">Consumíveis</option>
                  <option value="decoracao">Decoração</option>
                  <option value="pets">Pets</option>
                  <option value="pacotes">Pacotes</option>
                </select>
              </div>
            </div>

            {/* Upload de Imagem */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Imagem</label>
              <div
                className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                  dragActive
                    ? 'border-yellow-500 bg-yellow-500/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="item-image-upload"
                />

                {imagePreview ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img
                        src={imagePreview.url}
                        alt={imagePreview.name}
                        className="max-w-full h-auto max-h-48 rounded-lg border border-gray-600"
                      />
                      {imagePreview.uploading && (
                        <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                          <div className="text-white text-sm">Enviando...</div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <Check className="w-4 h-4 text-green-500" />
                      <span>{imagePreview.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-sm text-yellow-500 hover:text-yellow-400"
                    >
                      Trocar imagem
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <label
                      htmlFor="item-image-upload"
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

            <div className="flex items-center space-x-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500"
                />
                <span className="ml-2 text-gray-300">Ativo</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500"
                />
                <span className="ml-2 text-gray-300">Destaque</span>
              </label>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={cancelForm}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-2 bg-yellow-500 text-gray-900 font-medium rounded-lg hover:bg-yellow-400 transition-colors disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                <span>{saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Adicionar Item'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de Itens */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Itens Existentes</h2>
          {items.length === 0 ? (
            <p className="text-gray-400">Nenhum item cadastrado.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="border border-gray-700 rounded-lg p-4 hover:bg-gray-750 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-1">{item.name}</h3>
                      <p className="text-sm text-gray-400 mb-2">{item.category}</p>
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-32 h-32 object-cover rounded mb-2"
                        />
                      )}
                      <p className="text-gray-300 text-sm mb-2">{item.description}</p>
                      <p className="text-yellow-500 font-semibold">Cash: {item.price.toLocaleString('pt-BR')}</p>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <div className="flex items-center space-x-2">
                        {item.featured && (
                          <span className="px-2 py-1 bg-yellow-500 text-gray-900 text-xs font-medium rounded">Destaque</span>
                        )}
                        {item.active ? (
                          <span className="px-2 py-1 bg-green-500 text-white text-xs font-medium rounded">Ativo</span>
                        ) : (
                          <span className="px-2 py-1 bg-gray-600 text-white text-xs font-medium rounded">Inativo</span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
