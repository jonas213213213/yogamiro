'use client';

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

interface ColorsLoadedContextType {
  colorsLoaded: boolean;
  setColorsLoaded: (loaded: boolean) => void;
}

const ColorsLoadedContext = createContext<ColorsLoadedContextType | undefined>(undefined);

export function ColorsLoadedProvider({ children }: { children: ReactNode }) {
  const [colorsLoaded, setColorsLoaded] = useState(false);

  useEffect(() => {
    // Escutar evento de cores carregadas
    const handleColorsLoaded = () => {
      setColorsLoaded(true);
    };

    window.addEventListener('colors-loaded', handleColorsLoaded);
    
    return () => {
      window.removeEventListener('colors-loaded', handleColorsLoaded);
    };
  }, []);

  return (
    <ColorsLoadedContext.Provider value={{ colorsLoaded, setColorsLoaded }}>
      {children}
    </ColorsLoadedContext.Provider>
  );
}

export function useColorsLoaded() {
  const context = useContext(ColorsLoadedContext);
  if (context === undefined) {
    throw new Error('useColorsLoaded must be used within a ColorsLoadedProvider');
  }
  return context;
}


