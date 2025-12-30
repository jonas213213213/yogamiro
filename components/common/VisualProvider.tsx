'use client';

import { useEffect, useRef } from 'react';
import { settingsCache } from '@/lib/settings-cache-client';
import { debounce } from '@/lib/debounce';

export default function VisualProvider() {
  const isInitialLoad = useRef(true);
  const isApplying = useRef(false);
  
  useEffect(() => {
    // Aplicar configurações visuais do cache imediatamente se existirem
    const cachedVisual = settingsCache.get<Record<string, string>>('visual');
    if (cachedVisual) {
      applyVisual(cachedVisual, false); // false = não disparar eventos
    }
    
    // Carregar configurações visuais em background apenas na primeira carga
    // ou se não houver cache
    if (isInitialLoad.current && !cachedVisual) {
      loadAndApplyVisual();
      isInitialLoad.current = false;
    }
    
    // Debounce para evitar múltiplas requisições simultâneas
    const debouncedLoad = debounce(loadAndApplyVisual, 500);
    
    // Recarregar quando a página receber foco (pode ter sido atualizada em outra aba)
    const handleFocus = () => {
      // Só recarregar se cache estiver expirado
      const cacheEntry = settingsCache.getCacheEntry('visual');
      if (!cacheEntry) {
        debouncedLoad();
      }
    };
    
    // Escutar evento de atualização visual
    const handleVisualSave = (e?: CustomEvent) => {
      if (isApplying.current) return; // Evitar loops
      isApplying.current = true;
      
      settingsCache.invalidate('visual');
      // Se o evento tiver detalhes, aplicar imediatamente
      if (e?.detail) {
        applyVisual(e.detail, false); // false = não disparar eventos para evitar loop
        // Também atualizar o cache
        settingsCache.set('visual', e.detail, 10 * 60 * 1000);
      }
      // Recarregar do servidor em background apenas uma vez
      setTimeout(() => {
        loadAndApplyVisual();
        isApplying.current = false;
      }, 100);
    };
    
    const handleVisualUpdate = (e: CustomEvent) => {
      if (isApplying.current) return; // Evitar loops
      if (e.detail) {
        isApplying.current = true;
        applyVisual(e.detail, false); // false = não disparar eventos para evitar loop
        settingsCache.set('visual', e.detail, 10 * 60 * 1000);
        setTimeout(() => {
          isApplying.current = false;
        }, 100);
      }
    };
    
    window.addEventListener('focus', handleFocus);
    window.addEventListener('visual-settings-updated', handleVisualSave as EventListener);
    window.addEventListener('visual-updated', handleVisualUpdate as EventListener);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('visual-settings-updated', handleVisualSave as EventListener);
      window.removeEventListener('visual-updated', handleVisualUpdate as EventListener);
    };
  }, []);

  const loadAndApplyVisual = async () => {
    if (isApplying.current) return; // Evitar múltiplas requisições simultâneas
    
    try {
      isApplying.current = true;
      const res = await fetch('/api/settings?group=visual');
      const data = await res.json();
      
      if (data.settings) {
        // Salvar no cache
        settingsCache.set('visual', data.settings, 10 * 60 * 1000); // 10 minutos
        applyVisual(data.settings, false); // false = não disparar eventos para evitar loop
      }
    } catch (error) {
      console.error('Erro ao carregar configurações visuais:', error);
      // Se falhar, tentar usar cache se existir
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');
      if (cachedVisual) {
        applyVisual(cachedVisual, false);
      }
    } finally {
      isApplying.current = false;
    }
  };

  const applyVisual = (settings: Record<string, string>, dispatchEvents: boolean = true) => {
    // Aplicar nome do site
    if (settings.nome) {
      // Atualizar título da página
      document.title = settings.nome;
      
      // Atualizar nome no header (se existir elemento com id ou classe específica)
      const siteNameElements = document.querySelectorAll('[data-site-name]');
      siteNameElements.forEach((el) => {
        el.textContent = settings.nome;
      });
    }

    // Aplicar descrição
    if (settings.descricao) {
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', settings.descricao);
      }
    }

    // Aplicar favicon
    if (settings.favicon) {
      const faviconUrl = settings.favicon.startsWith('http') 
        ? settings.favicon 
        : settings.favicon.startsWith('/') 
          ? settings.favicon 
          : `/${settings.favicon}`;
      
      // Remover favicons existentes
      const existingFavicons = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]');
      existingFavicons.forEach((link) => link.remove());
      
      // Adicionar novo favicon
      const favicon = document.createElement('link');
      favicon.rel = 'icon';
      favicon.type = 'image/x-icon';
      favicon.href = faviconUrl;
      document.head.appendChild(favicon);
      
      // Adicionar também como shortcut icon para compatibilidade
      const shortcutIcon = document.createElement('link');
      shortcutIcon.rel = 'shortcut icon';
      shortcutIcon.href = faviconUrl;
      document.head.appendChild(shortcutIcon);
    }

    // Aplicar logos
    if (settings.logo_branca || settings.logo_escura) {
      // Verificar se está em modo escuro ou claro
      const isDark = document.documentElement.classList.contains('dark') || 
                     !document.documentElement.classList.contains('light');
      
      const logoUrl = isDark ? settings.logo_escura : settings.logo_branca;
      
      if (logoUrl) {
        const logoElements = document.querySelectorAll('[data-site-logo]');
        logoElements.forEach((el) => {
          if (el instanceof HTMLImageElement) {
            el.src = logoUrl.startsWith('http') 
              ? logoUrl 
              : logoUrl.startsWith('/') 
                ? logoUrl 
                : `/${logoUrl}`;
            el.style.display = 'block';
          } else if (el instanceof HTMLElement) {
            // Se for um elemento de texto, substituir por imagem
            const img = document.createElement('img');
            img.src = logoUrl.startsWith('http') 
              ? logoUrl 
              : logoUrl.startsWith('/') 
                ? logoUrl 
                : `/${logoUrl}`;
            img.alt = settings.nome || 'Logo';
            img.className = 'h-12 w-auto';
            el.replaceWith(img);
          }
        });
      }
    }

    // Aplicar cursor customizado
    const applyCursor = (cursorImageUrl: string) => {
      // Remover estilo de cursor existente
      const existingCursorStyle = document.getElementById('custom-cursor-style');
      if (existingCursorStyle) {
        existingCursorStyle.remove();
      }
      
      if (!cursorImageUrl || cursorImageUrl.trim() === '') {
        return;
      }
      
      // Normalizar URL do cursor
      let cursorUrl = cursorImageUrl.trim();
      if (!cursorUrl.startsWith('http') && !cursorUrl.startsWith('/')) {
        cursorUrl = `/${cursorUrl}`;
      }
      
      // Para arquivos .cur, usar diretamente; para PNG/SVG, adicionar coordenadas do hot spot
      const isCurFile = cursorUrl.toLowerCase().endsWith('.cur') || cursorUrl.toLowerCase().endsWith('.ico');
      const cursorValue = isCurFile 
        ? `url('${cursorUrl}'), auto`
        : `url('${cursorUrl}') 0 0, auto`; // 0 0 é o hot spot (ponto de clique) no canto superior esquerdo
      
      // Criar novo estilo para o cursor
      const cursorStyle = document.createElement('style');
      cursorStyle.id = 'custom-cursor-style';
      cursorStyle.textContent = `
        * {
          cursor: ${cursorValue} !important;
        }
        a, button, [role="button"], input[type="button"], input[type="submit"], 
        input[type="file"], select, textarea, [onclick], [tabindex]:not([tabindex="-1"]),
        label[for], .cursor-pointer {
          cursor: ${cursorValue.replace(', auto', ', pointer')} !important;
        }
        /* Fallback para elementos que não suportam cursor customizado */
        *:not(a):not(button):not([role="button"]):not(input):not(select):not(textarea) {
          cursor: ${cursorValue} !important;
        }
      `;
      document.head.appendChild(cursorStyle);
      
      // Pre-carregar a imagem para garantir que está disponível
      const img = new Image();
      img.onload = () => {
        console.log('Cursor customizado carregado com sucesso:', cursorUrl);
        // Forçar atualização do cursor após carregar
        document.body.style.cursor = 'default';
        setTimeout(() => {
          document.body.style.cursor = '';
        }, 10);
      };
      img.onerror = () => {
        console.warn('Erro ao carregar imagem do cursor, usando fallback:', cursorUrl);
        // Se falhar, remover o estilo customizado após um delay
        setTimeout(() => {
          const failedStyle = document.getElementById('custom-cursor-style');
          if (failedStyle) {
            failedStyle.remove();
          }
        }, 1000);
      };
      img.src = cursorUrl;
      
      // Forçar re-aplicação do cursor após um pequeno delay
      setTimeout(() => {
        const style = document.getElementById('custom-cursor-style');
        if (style && style.textContent) {
          // Re-aplicar o estilo para garantir que funcione
          const newStyle = document.createElement('style');
          newStyle.id = 'custom-cursor-style';
          newStyle.textContent = style.textContent;
          style.remove();
          document.head.appendChild(newStyle);
        }
      }, 100);
    };
    
    if (settings.imagem_cursor) {
      applyCursor(settings.imagem_cursor);
    } else {
      // Remover cursor customizado se não houver imagem
      const existingCursorStyle = document.getElementById('custom-cursor-style');
      if (existingCursorStyle) {
        existingCursorStyle.remove();
      }
    }

    // Disparar eventos apenas se solicitado (para evitar loops infinitos)
    if (dispatchEvents) {
      window.dispatchEvent(new CustomEvent('visual-updated', { detail: settings }));
      window.dispatchEvent(new CustomEvent('visual-settings-updated', { detail: settings }));
    }
  };

  return null;
}

