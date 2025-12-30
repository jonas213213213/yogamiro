'use client';

import { useState } from 'react';
import ColorsLoader from './ColorsLoader';

export default function ColorsLoaderWrapper({ children }: { children: React.ReactNode }) {
  const [colorsLoaded, setColorsLoaded] = useState(false);

  if (!colorsLoaded) {
    return (
      <>
        <ColorsLoader onColorsLoaded={() => setColorsLoaded(true)} />
        <div style={{ visibility: 'hidden', height: '100vh', overflow: 'hidden' }}>{children}</div>
      </>
    );
  }

  return <>{children}</>;
}


