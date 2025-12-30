'use client';

import { usePathname } from 'next/navigation';

export default function ConditionalMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // No admin, não precisa do padding-top porque não tem header
  const isAdmin = pathname?.startsWith('/admin');
  
  return (
    <main className={`flex-grow ${isAdmin ? '' : 'pt-20'}`}>
      {children}
    </main>
  );
}


