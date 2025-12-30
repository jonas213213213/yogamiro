'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Não rastrear visitas no admin
    if (pathname?.startsWith('/admin')) {
      return;
    }

    // Registrar visita após um pequeno delay para não bloquear o carregamento
    const timer = setTimeout(() => {
      const referrer = document.referrer || '';
      
      fetch('/api/analytics/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_path: pathname || '/',
          referrer: referrer,
        }),
      }).catch((error) => {
        // Silenciosamente ignorar erros de tracking
        console.error('Erro ao registrar visita:', error);
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}


