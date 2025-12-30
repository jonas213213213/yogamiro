import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import ConditionalHeader from '@/components/layout/ConditionalHeader';
import ConditionalFooter from '@/components/layout/ConditionalFooter';
import ConditionalMain from '@/components/layout/ConditionalMain';
import { AuthProvider } from '@/hooks/useAuth';
import ColorProvider from '@/components/common/ColorProvider';
import DynamicColorStyles from '@/components/common/DynamicColorStyles';
import VisualProvider from '@/components/common/VisualProvider';
import DynamicMetadata from '@/components/common/DynamicMetadata';
import LoadingScreen from '@/components/common/LoadingScreen';
import ColorsLoaderWrapper from '@/components/common/ColorsLoaderWrapper';
import VisitTracker from '@/components/common/VisitTracker';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'YogamiRO - Servidor Privado Ragnarok Online',
  description: 'Servidor privado de Ragnarok Online com sistema único de rates escolhíveis. Escolha sua experiência: IX Temporada, 25x, 50x ou 100x!',
  keywords: 'Ragnarok Online, RO, servidor privado, MMORPG, rates escolhíveis',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={inter.className}>
        <ColorsLoaderWrapper>
          <LoadingScreen />
          <DynamicMetadata />
          <ColorProvider />
          <DynamicColorStyles />
          <VisualProvider />
          <AuthProvider>
            <VisitTracker />
            <div className="min-h-screen flex flex-col">
              <ConditionalHeader />
              <ConditionalMain>
                {children}
              </ConditionalMain>
              <ConditionalFooter />
            </div>
            <Toaster position="top-right" />
          </AuthProvider>
        </ColorsLoaderWrapper>
      </body>
    </html>
  );
}


