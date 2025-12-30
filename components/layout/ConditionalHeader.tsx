'use client';

import { usePathname } from 'next/navigation';
import Header from './Header';

export default function ConditionalHeader() {
  const pathname = usePathname();
  
  // Não mostrar header nas rotas do admin
  if (pathname?.startsWith('/admin')) {
    return null;
  }
  
  return <Header />;
}


