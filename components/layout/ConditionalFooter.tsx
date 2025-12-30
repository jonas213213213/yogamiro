'use client';

import { usePathname } from 'next/navigation';
import Footer from './Footer';

export default function ConditionalFooter() {
  const pathname = usePathname();
  
  // Não mostrar footer nas rotas do admin
  if (pathname?.startsWith('/admin')) {
    return null;
  }
  
  return <Footer />;
}


