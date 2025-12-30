'use client';

import { useEffect } from 'react';

export default function DynamicMetadata() {
  useEffect(() => {
    const updateMetadata = async (settings?: Record<string, string>) => {
      try {
        let visualSettings = settings;
        
        // Se não foram fornecidas, tentar do cache primeiro
        if (!visualSettings) {
          const { settingsCache } = await import('@/lib/settings-cache-client');
          visualSettings = settingsCache.get<Record<string, string>>('visual');
        }
        
        // Se ainda não tiver, fazer fetch apenas uma vez
        if (!visualSettings) {
          const res = await fetch('/api/settings?group=visual');
          const data = await res.json();
          visualSettings = data.settings;
        }
        
        if (visualSettings) {
          // Atualizar título
          if (visualSettings.nome) {
            document.title = visualSettings.nome;
          }
          
          // Atualizar meta description
          if (visualSettings.descricao) {
            let metaDesc = document.querySelector('meta[name="description"]');
            if (!metaDesc) {
              metaDesc = document.createElement('meta');
              metaDesc.setAttribute('name', 'description');
              document.head.appendChild(metaDesc);
            }
            metaDesc.setAttribute('content', visualSettings.descricao);
          }
        }
      } catch (error) {
        console.error('Erro ao atualizar metadata:', error);
      }
    };

    // Carregar inicialmente do cache
    updateMetadata();

    // Escutar atualizações (usar dados do evento para evitar fetch)
    const handleVisualUpdate = (e: CustomEvent) => {
      if (e.detail) {
        updateMetadata(e.detail);
      }
    };

    window.addEventListener('visual-updated', handleVisualUpdate as EventListener);
    window.addEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate as EventListener);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    };
  }, []);

  return null;
}

