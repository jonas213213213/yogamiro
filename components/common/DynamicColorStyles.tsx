'use client';

import { useEffect } from 'react';

export default function DynamicColorStyles() {
  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'dynamic-color-styles';
    document.head.appendChild(style);

    const updateStyles = () => {
      style.textContent = `
        /* Background Principal */
        body,
        .bg-ro-dark {
          background-color: var(--color-bg-main, #0f172a) !important;
        }

        /* Navtop (Header) - Aplicar a todos os headers */
        header,
        header[style*="background"],
        header.bg-ro-dark,
        header[class*="bg-gray"] {
          background-color: var(--color-navtop, #0f172a) !important;
        }

        /* Footer - Aplicar a todos os footers */
        footer,
        footer[style*="background"],
        footer.bg-ro-dark-lighter,
        footer[class*="bg-gray"] {
          background-color: var(--color-footer, #1e293b) !important;
        }

        /* Sidebar (Admin) */
        aside.bg-gray-800 {
          background-color: var(--color-sidebar, #1f2937) !important;
        }

        /* Side Menu Box (Admin) */
        .bg-gray-750,
        button[class*="bg-gray-750"],
        div[class*="bg-gray-750"] {
          background-color: var(--color-side-menu-box, #2f3033) !important;
        }

        /* Carousel Banners */
        .bg-carousel-banners {
          background-color: var(--color-carousel-banners, #1A191A) !important;
        }

        /* Botões */
        .btn-primary,
        button[class*="btn-primary"] {
          background-color: var(--color-btn-login-bg, #4d9e5e) !important;
          color: var(--color-btn-login-text, #ffffff) !important;
          border-color: var(--color-btn-login-border, transparent) !important;
        }

        .btn-secondary,
        button[class*="btn-secondary"] {
          background-color: var(--color-btn-register-bg, transparent) !important;
          color: var(--color-btn-register-text, #ffffff) !important;
        }

        /* Saldo no Navtop */
        .balance-value,
        [class*="balance"] {
          color: var(--color-saldo-navtop, #4d9e5e) !important;
        }

        /* Ícones Bottom Nav */
        .bottom-navigation svg,
        .bottom-navigation .icon {
          color: var(--color-icons-bottom-nav, #4d9e5e) !important;
        }
      `;
    };

    updateStyles();

    // Escutar mudanças de cores
    const handleColorUpdate = () => {
      updateStyles();
    };

    window.addEventListener('color-updated', handleColorUpdate);
    
    // DESABILITADO TEMPORARIAMENTE - Polling desativado para evitar muitas conexões
    // const interval = setInterval(updateStyles, 30000);

    return () => {
      // clearInterval(interval); // Comentado porque interval está desabilitado
      window.removeEventListener('color-updated', handleColorUpdate);
      style.remove();
    };
  }, []);

  return null;
}


