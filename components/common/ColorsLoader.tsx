'use client';

import { useEffect } from 'react';
import { settingsCache } from '@/lib/settings-cache-client';

interface ColorsLoaderProps {
  onColorsLoaded: () => void;
}

export default function ColorsLoader({ onColorsLoaded }: ColorsLoaderProps) {
  useEffect(() => {
    const loadColors = async () => {
      try {
        // Tentar carregar do cache primeiro
        const cachedColors = settingsCache.get<Record<string, string>>('colors');
        if (cachedColors) {
          applyColors(cachedColors);
          onColorsLoaded();
          window.dispatchEvent(new Event('colors-loaded'));
          window.dispatchEvent(new Event('color-updated'));
          
          // Atualizar cache em background
          fetch('/api/settings?group=colors')
            .then(res => res.json())
            .then(data => {
              if (data.settings) {
                settingsCache.set('colors', data.settings, 10 * 60 * 1000);
                applyColors(data.settings);
                window.dispatchEvent(new Event('color-updated'));
              }
            })
            .catch(err => console.error('Erro ao atualizar cores em background:', err));
          
          return;
        }
        
        // Se não houver cache, carregar normalmente
        const res = await fetch('/api/settings?group=colors');
        const data = await res.json();
        
        if (data.settings) {
          settingsCache.set('colors', data.settings, 10 * 60 * 1000);
          applyColors(data.settings);
        }
        
        // Marcar como carregado
        onColorsLoaded();
        
        // Disparar evento para outros componentes
        window.dispatchEvent(new Event('colors-loaded'));
        window.dispatchEvent(new Event('color-updated'));
      } catch (error) {
        console.error('Erro ao carregar cores:', error);
        // Mesmo com erro, marcar como carregado para não travar a página
        onColorsLoaded();
      }
    };

    loadColors();
  }, [onColorsLoaded]);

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
  };

  return null;
}

