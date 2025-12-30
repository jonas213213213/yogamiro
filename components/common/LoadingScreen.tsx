'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function LoadingScreen() {
  const [loadingImage, setLoadingImage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const pathname = usePathname();

  // Só mostrar na página inicial
  const isHomePage = pathname === '/';

  useEffect(() => {
    if (!isHomePage) {
      setIsLoading(false);
      return;
    }

    // Carregar imagem de loading das configurações (usar cache primeiro)
    const loadLoadingImage = async () => {
      try {
        // Tentar carregar do cache primeiro
        const { settingsCache } = await import('@/lib/settings-cache-client');
        const cachedVisual = settingsCache.get<Record<string, string>>('visual');
        
        if (cachedVisual?.imagem_loading) {
          const imageUrl = cachedVisual.imagem_loading;
          const fullUrl = imageUrl.startsWith('http') 
            ? imageUrl 
            : imageUrl.startsWith('/') 
              ? imageUrl 
              : `/${imageUrl}`;
          setLoadingImage(fullUrl);
          
          // Não fazer fetch aqui - deixar o VisualProvider gerenciar
          // Apenas escutar eventos de atualização
          return;
        }
        
        // Se não houver cache, carregar normalmente
        const res = await fetch('/api/settings?group=visual');
        const data = await res.json();
        if (data.settings?.imagem_loading) {
          settingsCache.set('visual', data.settings, 10 * 60 * 1000);
          const imageUrl = data.settings.imagem_loading;
          const fullUrl = imageUrl.startsWith('http') 
            ? imageUrl 
            : imageUrl.startsWith('/') 
              ? imageUrl 
              : `/${imageUrl}`;
          setLoadingImage(fullUrl);
        }
      } catch (error) {
        console.error('Erro ao carregar imagem de loading:', error);
      }
    };

    // Escutar atualizações de imagem de loading via eventos
    const handleVisualUpdate = (e: CustomEvent) => {
      if (e.detail?.imagem_loading) {
        const imageUrl = e.detail.imagem_loading;
        const fullUrl = imageUrl.startsWith('http') 
          ? imageUrl 
          : imageUrl.startsWith('/') 
            ? imageUrl 
            : `/${imageUrl}`;
        setLoadingImage(fullUrl);
      }
    };
    
    window.addEventListener('visual-updated', handleVisualUpdate as EventListener);
    window.addEventListener('visual-settings-updated', handleVisualUpdate as EventListener);

    loadLoadingImage();

    // Verificar quando tudo está realmente carregado
    const checkEverythingLoaded = async () => {
      // Verificar se a página está carregada
      if (document.readyState !== 'complete') {
        return;
      }

      // Aguardar um pouco para garantir que componentes React renderizaram
      await new Promise(resolve => setTimeout(resolve, 500));

      // Verificar se há elementos principais na página
      const mainContent = document.querySelector('main');
      const header = document.querySelector('header');
      
      if (!mainContent || !header) {
        return;
      }

      // Verificar se todas as imagens estão carregadas
      const images = document.querySelectorAll('img');
      let imagesLoaded = 0;
      let imagesToLoad = 0;

      const checkImages = () => {
        return new Promise<void>((resolve) => {
          if (images.length === 0) {
            resolve();
            return;
          }

          images.forEach((img) => {
            if (img.complete && img.naturalHeight !== 0) {
              imagesLoaded++;
            } else {
              imagesToLoad++;
              img.onload = () => {
                imagesLoaded++;
                if (imagesLoaded === images.length) {
                  resolve();
                }
              };
              img.onerror = () => {
                imagesLoaded++;
                if (imagesLoaded === images.length) {
                  resolve();
                }
              };
            }
          });

          if (imagesToLoad === 0) {
            resolve();
          }

          // Timeout de segurança - aguardar no máximo 5 segundos
          setTimeout(() => {
            resolve();
          }, 5000);
        });
      };

      // Verificar se todas as requisições de API terminaram
      // Aguardar um pouco mais para garantir que todas as requisições iniciais terminaram
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Verificar imagens
      await checkImages();

      // Aguardar mais um pouco para garantir que tudo está renderizado
      await new Promise(resolve => setTimeout(resolve, 300));

      // Verificar novamente se os elementos principais estão presentes
      const finalMainContent = document.querySelector('main');
      const finalHeader = document.querySelector('header');
      
      if (finalMainContent && finalHeader) {
        setIsLoading(false);
      }
    };

    // Verificar imediatamente se já está carregado
    checkEverythingLoaded();

    // Escutar eventos de carregamento
    const handleLoad = () => {
      checkEverythingLoaded();
    };
    
    if (document.readyState !== 'complete') {
      window.addEventListener('load', handleLoad);
      document.addEventListener('DOMContentLoaded', handleLoad);
    }
    
    // Cleanup function
    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate as EventListener);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
      window.removeEventListener('load', handleLoad);
      document.removeEventListener('DOMContentLoaded', handleLoad);
    };
  }, [isHomePage]);

  // Pre-carregar a imagem de loading
  useEffect(() => {
    if (loadingImage && isHomePage) {
      const img = new Image();
      img.onload = () => setImageLoaded(true);
      img.onerror = () => setImageLoaded(true); // Mesmo com erro, mostrar algo
      img.src = loadingImage;
    } else if (!loadingImage) {
      setImageLoaded(true);
    }
  }, [loadingImage, isHomePage]);

  if (!isLoading || !isHomePage) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-ro-dark flex items-center justify-center">
      {loadingImage && imageLoaded ? (
        <div className="flex flex-col items-center justify-center">
          <img
            src={loadingImage}
            alt="Carregando..."
            className="max-w-md w-full h-auto"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-400 text-lg">Carregando...</p>
        </div>
      )}
    </div>
  );
}
