'use client';

import { useEffect, useState } from 'react';
import { ShoppingCart, Gift } from 'lucide-react';

interface ShopItem {
  id: number;
  name: string;
  description?: string;
  category: string;
  price: number;
  image?: string;
  image_url?: string; // Para compatibilidade
}

export default function LojaPage() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/shop');
      const data = await res.json();
      setItems(data.items || []);
    } catch (error) {
      console.error('Erro ao buscar itens:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ro-dark py-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-heading text-yellow-500 mb-4">Loja Virtual</h1>
          <p className="text-gray-400 text-lg">Compre itens e serviços com seus pontos</p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">Carregando itens...</div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <Gift className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">Nenhum item disponível no momento</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-ro-dark-lighter rounded-lg overflow-hidden card-hover"
              >
                {(item.image || item.image_url) ? (
                  <img
                    src={item.image || item.image_url}
                    alt={item.name}
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg-ro-dark flex items-center justify-center">
                    <Gift className="w-16 h-16 text-gray-600" />
                  </div>
                )}
                <div className="p-6">
                  <h3 className="text-xl font-heading text-white mb-2">{item.name}</h3>
                  {item.description && (
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-yellow-500 font-bold text-lg">
                      {item.price || (item as any).price_points || 0} Cash
                    </span>
                    <button className="btn-primary flex items-center text-sm">
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Comprar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


