'use client';

import { useEffect, useRef } from 'react';
import { settingsCache } from '@/lib/settings-cache-client';
import { debounce } from '@/lib/debounce';

export default function ColorProvider() {
  const isInitialLoad = useRef(true);
  
  useEffect(() => {
    // Aplicar cores do cache imediatamente se existirem
    const cachedColors = settingsCache.get<Record<string, string>>('colors');
    if (cachedColors) {
      applyColors(cachedColors);
    }
    
    // Carregar cores em background apenas na primeira carga ou se não houver cache
    if (isInitialLoad.current && !cachedColors) {
      loadAndApplyColors();
      isInitialLoad.current = false;
    }
    
    // Debounce para evitar múltiplas requisições simultâneas
    const debouncedLoad = debounce(loadAndApplyColors, 500);
    
    // Recarregar quando a página recebe foco (pode ter sido atualizada em outra aba)
    const handleFocus = () => {
      // Só recarregar se cache estiver expirado
      const cacheEntry = settingsCache.getCacheEntry('colors');
      if (!cacheEntry) {
        debouncedLoad();
      }
    };
    
    // Escutar evento de atualização de cores (disparado quando cores são salvas)
    const handleColorSave = () => {
      console.log('Cores salvas, recarregando...');
      settingsCache.invalidate('colors');
      // Aguardar um pouco para garantir que o banco foi atualizado
      setTimeout(() => {
        loadAndApplyColors();
      }, 200);
    };
    
    // Escutar também o evento color-updated para atualizar imediatamente
    const handleColorUpdate = () => {
      const cachedColors = settingsCache.get<Record<string, string>>('colors');
      if (cachedColors) {
        applyColors(cachedColors);
      }
    };
    
    window.addEventListener('focus', handleFocus);
    window.addEventListener('colors-saved', handleColorSave);
    window.addEventListener('color-updated', handleColorUpdate);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('colors-saved', handleColorSave);
      window.removeEventListener('color-updated', handleColorUpdate);
    };
  }, []);

  const loadAndApplyColors = async () => {
    try {
      const res = await fetch('/api/settings?group=colors');
      const data = await res.json();
      
      if (data.settings) {
        // Salvar no cache
        settingsCache.set('colors', data.settings, 10 * 60 * 1000); // 10 minutos
        applyColors(data.settings);
      }
    } catch (error) {
      console.error('Erro ao carregar cores:', error);
      // Se falhar, tentar usar cache se existir
      const cachedColors = settingsCache.get<Record<string, string>>('colors');
      if (cachedColors) {
        applyColors(cachedColors);
      }
    }
  };

  const applyColors = (colors: Record<string, string>) => {
    const root = document.documentElement;
    
    // Mapeamento direto para as novas CSS variables
    const cssMap: Record<string, string> = {
      background_principal: '--color-bg-main',
      background_principal_dark: '--color-bg-main-dark',
      carousel_banners: '--color-carousel-banners',
      carousel_banners_dark: '--color-carousel-banners-dark',
      sidebar: '--color-sidebar',
      sidebar_dark: '--color-sidebar-dark',
      navtop: '--color-navtop',
      navtop_dark: '--color-navtop-dark',
      side_menu_box: '--color-side-menu-box',
      side_menu_box_dark: '--color-side-menu-box-dark',
      footer_color: '--color-footer',
      footer_color_dark: '--color-footer-dark',
      bottom_navigation: '--color-bottom-nav',
      bottom_navigation_dark: '--color-bottom-nav-dark',
      cor_icones_bottom_nav: '--color-icons-bottom-nav',
      cor_saldo_navtop: '--color-saldo-navtop',
      bg_botao_deposito_navtop: '--color-btn-deposit-bg',
      texto_botao_deposito_navtop: '--color-btn-deposit-text',
      borda_botao_deposito_navtop: '--color-btn-deposit-border',
      bg_botao_login_navtop: '--color-btn-login-bg',
      texto_botao_login_navtop: '--color-btn-login-text',
      borda_botao_login_navtop: '--color-btn-login-border',
      bg_botao_registro_navtop: '--color-btn-register-bg',
      texto_botao_registro_navtop: '--color-btn-register-text',
    };

    // Aplicar cada cor
    Object.entries(colors).forEach(([key, value]) => {
      if (value && value.trim() !== '') {
        const cssVar = cssMap[key];
        if (cssVar) {
          root.style.setProperty(cssVar, value.trim());
        }
      }
    });
    
    // Disparar evento para atualizar estilos
    window.dispatchEvent(new Event('color-updated'));
  };

  return null;
}

