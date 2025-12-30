'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Menu, X, User, LogOut, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import ServerStatus from '@/components/common/ServerStatus';

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [siteName, setSiteName] = useState('YogamiRO');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [headerOpacity, setHeaderOpacity] = useState<number>(100);
  const [headerBgColor, setHeaderBgColor] = useState<string>('rgba(15, 23, 42, 1)'); // Cor padrão com opacidade
  const { user, logout } = useAuth();

  // Função para converter hex para rgba
  const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Carregar cor do header diretamente da API
  const loadHeaderColor = async () => {
    try {
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedColors = settingsCache.get<Record<string, string>>('colors');
      
      if (cachedColors?.navtop) {
        const headerColor = cachedColors.navtop.trim();
        const opacity = headerOpacity / 100;
        
        let finalColor: string;
        if (headerColor.startsWith('#')) {
          finalColor = hexToRgba(headerColor, opacity);
        } else {
          const rgbaMatch = headerColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (rgbaMatch) {
            finalColor = `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${opacity})`;
          } else {
            finalColor = hexToRgba('#0f172a', opacity);
          }
        }
        setHeaderBgColor(finalColor);
        return;
      }
    } catch (error) {
      console.error('Erro ao carregar cor do header do cache:', error);
    }
    
    // Fallback: tentar ler da variável CSS
    try {
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        const root = getComputedStyle(document.documentElement);
        const headerColor = root.getPropertyValue('--color-navtop').trim() || '#0f172a';
        const opacity = headerOpacity / 100;
        
        let finalColor: string;
        if (headerColor.startsWith('#')) {
          finalColor = hexToRgba(headerColor, opacity);
        } else {
          const rgbaMatch = headerColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (rgbaMatch) {
            finalColor = `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${opacity})`;
          } else {
            finalColor = hexToRgba('#0f172a', opacity);
          }
        }
        setHeaderBgColor(finalColor);
      }
    } catch (error) {
      setHeaderBgColor(hexToRgba('#0f172a', headerOpacity / 100));
    }
  };

  // Atualizar cor do header com opacidade
  const updateHeaderBgColor = () => {
    loadHeaderColor();
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    // Carregar configurações visuais do cache primeiro (async)
    const loadVisualFromCache = async () => {
      try {
        const { settingsCache } = await import('@/lib/settings-cache-client');
        const cachedVisual = settingsCache.get<Record<string, string>>('visual');
        
        if (cachedVisual) {
          if (cachedVisual.nome) {
            setSiteName(cachedVisual.nome);
          }
          
          if (cachedVisual.header_opacidade) {
            const newOpacity = parseInt(cachedVisual.header_opacidade) || 100;
            setHeaderOpacity(newOpacity);
          }
          
          const isDark = document.documentElement.classList.contains('dark');
          const logo = isDark ? cachedVisual.logo_escura : cachedVisual.logo_branca;
          if (logo) {
            setLogoUrl(logo);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar do cache:', error);
      }
    };

    // Aplicar do cache imediatamente
    loadVisualFromCache();

    // Escutar atualizações
    const handleVisualUpdate = (e: CustomEvent) => {
      const settings = e.detail;
      if (settings.nome) {
        setSiteName(settings.nome);
      }
      
      // Atualizar opacidade do header
      if (settings.header_opacidade) {
        const newOpacity = parseInt(settings.header_opacidade) || 100;
        setHeaderOpacity(newOpacity);
      }
      
      const isDark = document.documentElement.classList.contains('dark');
      const logo = isDark ? settings.logo_escura : settings.logo_branca;
      if (logo) {
        setLogoUrl(logo);
      }
    };

    window.addEventListener('visual-updated', handleVisualUpdate as EventListener);
    window.addEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate as EventListener);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    };
  }, []);

  const navLinks = [
    { href: '/', label: 'Início' },
    { href: '/sobre', label: 'Info' },
    { href: '/downloads', label: 'Downloads' },
    { href: '/forum', label: 'Fórum' },
    { href: '/suporte', label: 'Suporte' },
  ];

  // Atualizar cor quando opacidade ou cores mudarem
  useEffect(() => {
    // Atualizar imediatamente quando opacidade mudar
    const updateImmediately = () => {
      if (typeof window !== 'undefined') {
        updateHeaderBgColor();
      }
    };
    
    // Atualizar imediatamente
    updateImmediately();
    
    // Aguardar um pouco e atualizar novamente para garantir
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      setTimeout(updateImmediately, 50);
      setTimeout(updateImmediately, 200);
      setTimeout(updateImmediately, 500);
    }
    
    // Escutar mudanças de cores
    const handleColorUpdate = () => {
      setTimeout(() => updateHeaderBgColor(), 100);
      setTimeout(() => updateHeaderBgColor(), 500);
    };
    
    // Escutar mudanças visuais (incluindo opacidade)
    const handleVisualUpdate = () => {
      setTimeout(() => updateHeaderBgColor(), 100);
      setTimeout(() => updateHeaderBgColor(), 500);
    };
    
    window.addEventListener('color-updated', handleColorUpdate);
    window.addEventListener('colors-loaded', handleColorUpdate);
    window.addEventListener('colors-saved', handleColorUpdate);
    window.addEventListener('visual-updated', handleVisualUpdate);
    window.addEventListener('visual-settings-updated', handleVisualUpdate);
    
    // Carregar cor inicial
    loadHeaderColor();
    
    // Atualizar periodicamente para garantir que a cor está sempre correta (a cada 10 segundos, não 2)
    const interval = setInterval(() => {
      updateHeaderBgColor();
    }, 10000);
    
    return () => {
      window.removeEventListener('color-updated', handleColorUpdate);
      window.removeEventListener('colors-loaded', handleColorUpdate);
      window.removeEventListener('colors-saved', handleColorUpdate);
      window.removeEventListener('visual-updated', handleVisualUpdate);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate);
      clearInterval(interval);
    };
  }, [headerOpacity]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'backdrop-blur-md shadow-lg'
          : ''
      }`}
      style={{ 
        backgroundColor: headerBgColor,
        // Garantir que a variável CSS também esteja disponível
        '--header-bg-opacity': headerOpacity / 100,
      } as React.CSSProperties & { '--header-bg-opacity': number }}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          {logoUrl && (
            <Link href="/" className="flex items-center space-x-3">
              <img
                src={logoUrl.startsWith('http') ? logoUrl : logoUrl.startsWith('/') ? logoUrl : `/${logoUrl}`}
                alt={siteName || 'Logo'}
                className="h-12 w-auto max-w-[200px] object-contain"
                data-site-logo
              />
            </Link>
          )}

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-gray-300 hover:text-yellow-500 transition-colors font-semibold text-xl lg:text-2xl"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Server Status & Auth */}
          <div className="hidden md:flex items-center space-x-4">
            <ServerStatus />
            {user ? (
              <div className="flex items-center space-x-3">
                <Link
                  href="/painel"
                  className="flex items-center space-x-2 text-gray-300 hover:text-yellow-500 transition-colors text-lg lg:text-xl font-medium"
                >
                  <User className="w-5 h-5" />
                  <span>{user.username}</span>
                </Link>
                {user.role === 'admin' && (
                  <Link
                    href="/admin"
                    className="flex items-center space-x-2 text-yellow-500 hover:text-yellow-400 text-lg lg:text-xl"
                  >
                    <Settings className="w-5 h-5" />
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="flex items-center space-x-2 text-gray-300 hover:text-red-400 transition-colors text-lg lg:text-xl"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  href="/login"
                  className="btn-secondary text-base lg:text-lg"
                >
                  Login
                </Link>
                <Link
                  href="/cadastro"
                  className="btn-primary text-base lg:text-lg"
                >
                  Cadastrar
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-gray-300 hover:text-yellow-500 text-xl lg:text-2xl font-semibold"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-700 animate-fade-in">
            <nav className="flex flex-col space-y-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-gray-300 hover:text-yellow-500 transition-colors py-2 text-xl lg:text-2xl font-semibold"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-4 border-t border-gray-700">
                <ServerStatus />
                {user ? (
                  <>
                    <Link
                      href="/painel"
                      className="flex items-center space-x-2 text-gray-300 py-2 text-lg lg:text-xl"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <User className="w-5 h-5" />
                      <span>Meu Painel</span>
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center space-x-2 text-red-400 py-2 text-lg lg:text-xl"
                    >
                      <LogOut className="w-5 h-5" />
                      <span>Sair</span>
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col space-y-2 pt-2">
                    <Link
                      href="/login"
                      className="btn-secondary text-center text-base lg:text-lg"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Login
                    </Link>
                    <Link
                      href="/cadastro"
                      className="btn-primary text-center text-base lg:text-lg"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Cadastrar
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

