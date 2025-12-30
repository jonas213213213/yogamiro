'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';
import { News } from '@/types';
import NewsCard from '@/components/home/NewsCard';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroImage, setHeroImage] = useState<string>('');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [newsBgColor, setNewsBgColor] = useState<string>('#1e293b');
  const [heroRightImage, setHeroRightImage] = useState<string>('');
  const [loginHeroColor, setLoginHeroColor] = useState<string>('#1e293b');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const { login, user, logout, loading: authLoading } = useAuth();
  const router = useRouter();

  // Função para converter hex para rgba
  const hexToRgba = (hex: string, alpha: number = 1): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Carregar imagem do Hero quando o componente montar
  useEffect(() => {
    fetchNews();
    loadHeroImage();
    loadHeroRightImage();
    loadNewsBgColor();
    loadLoginHeroColor();
  }, []);

  // Monitorar mudanças na heroImage - exibir imediatamente se URL existe
  useEffect(() => {
    if (!heroImage) {
      setImageLoaded(false);
      setImageError(false);
      return;
    }

    // Exibir a imagem imediatamente se a URL existe
    // Não esperar pelo evento onload para melhorar performance
    setImageLoaded(true);
    setImageError(false);

    // Verificar se há erro de carregamento em background (sem bloquear exibição)
    const img = new Image();
    let isMounted = true;

    const handleError = () => {
      if (isMounted) {
        console.error('Erro ao carregar imagem do Hero:', heroImage);
        setImageError(true);
        setImageLoaded(false);
      }
    };

    img.onerror = handleError;
    img.src = heroImage;

    // Se a imagem já está em cache, marcar como carregada
    if (img.complete && img.naturalHeight !== 0) {
      setImageError(false);
      setImageLoaded(true);
    }

    return () => {
      isMounted = false;
      img.onerror = null;
    };
  }, [heroImage]);

  // Escutar atualizações de configurações visuais
  useEffect(() => {
    const handleVisualUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<any>;
      if (customEvent.detail?.imagem_hero) {
        const imageUrl = customEvent.detail.imagem_hero;
        const fullUrl = imageUrl.startsWith('http') 
          ? imageUrl 
          : imageUrl.startsWith('/') 
            ? imageUrl 
            : `/${imageUrl}`;
        console.log('Imagem do Hero atualizada via evento:', fullUrl);
        // Resetar estados ao atualizar imagem
        setImageLoaded(false);
        setImageError(false);
        setHeroImage(fullUrl);
      } else {
        // Se não houver imagem, limpar
        setHeroImage('');
        setImageLoaded(false);
        setImageError(false);
      }
      
      // Atualizar cor de fundo das notícias
      if (customEvent.detail?.cor_fundo_noticias) {
        setNewsBgColor(customEvent.detail.cor_fundo_noticias);
      }
      // Atualizar cor do login do Hero
      if (customEvent.detail?.cor_login_hero) {
        setLoginHeroColor(customEvent.detail.cor_login_hero);
      }
    };
    
    // Escutar mudanças de cores e imagens
    const handleColorUpdate = async () => {
      // Recarregar cor de fundo das notícias, imagens do Hero e cor do login
      loadLoginHeroColor();
      loadNewsBgColor();
      loadHeroRightImage();
    };
    
    // Escutar ambos os eventos para garantir compatibilidade
    window.addEventListener('visual-updated', handleVisualUpdate);
    window.addEventListener('visual-settings-updated', handleVisualUpdate);
    window.addEventListener('color-updated', handleColorUpdate);
    
    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate);
      window.removeEventListener('color-updated', handleColorUpdate);
    };
  }, []);

  const loadHeroRightImage = async () => {
    try {
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');
      
      if (cachedVisual?.imagem_hero_direita) {
        const imageUrl = cachedVisual.imagem_hero_direita;
        const fullUrl = imageUrl.startsWith('http') 
          ? imageUrl 
          : imageUrl.startsWith('/') 
            ? imageUrl 
            : `/${imageUrl}`;
        setHeroRightImage(fullUrl);
        return;
      }
    } catch (error) {
      console.error('Erro ao carregar imagem do lado direito do Hero:', error);
    }
    
    // Fallback: buscar da API
    try {
      const res = await fetch('/api/settings?group=visual');
      const data = await res.json();
      if (data.imagem_hero_direita) {
        const imageUrl = data.imagem_hero_direita;
        const fullUrl = imageUrl.startsWith('http') 
          ? imageUrl 
          : imageUrl.startsWith('/') 
            ? imageUrl 
            : `/${imageUrl}`;
        setHeroRightImage(fullUrl);
      }
    } catch (error) {
      console.error('Erro ao buscar imagem do lado direito do Hero:', error);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    const success = await login(username, password);
    setLoginLoading(false);
    if (success) {
      router.push('/painel');
    }
  };

  // Função para mascarar o email
  const maskEmail = (email: string): string => {
    if (!email) return '';
    const [localPart, domain] = email.split('@');
    if (!domain) return email;
    
    // Mostrar primeiros 3 caracteres do local part e mascarar o resto
    const visibleLocal = localPart.substring(0, 3);
    const maskedLocal = '*'.repeat(Math.max(0, localPart.length - 3));
    
    // Mostrar domínio completo ou parcialmente mascarado
    const domainParts = domain.split('.');
    if (domainParts.length >= 2) {
      const domainName = domainParts[0];
      const extension = domainParts.slice(1).join('.');
      const visibleDomain = domainName.substring(0, 2);
      const maskedDomain = '*'.repeat(Math.max(0, domainName.length - 2));
      return `${visibleLocal}${maskedLocal}@${visibleDomain}${maskedDomain}.${extension}`;
    }
    
    return `${visibleLocal}${maskedLocal}@${domain}`;
  };

  const loadLoginHeroColor = async () => {
    try {
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');
      
      if (cachedVisual?.cor_login_hero) {
        setLoginHeroColor(cachedVisual.cor_login_hero);
        return;
      }
    } catch (error) {
      console.error('Erro ao carregar cor do login do Hero:', error);
    }
    
    // Fallback: buscar da API
    try {
      const res = await fetch('/api/settings?group=visual');
      const data = await res.json();
      if (data.cor_login_hero) {
        setLoginHeroColor(data.cor_login_hero);
      }
    } catch (error) {
      console.error('Erro ao buscar cor do login do Hero:', error);
    }
  };

  const loadNewsBgColor = async () => {
    try {
      // Tentar carregar do cache primeiro
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');
      
      if (cachedVisual?.cor_fundo_noticias) {
        setNewsBgColor(cachedVisual.cor_fundo_noticias);
        return;
      }
      
      // Se não houver cache, aguardar um pouco e tentar novamente (deixar VisualProvider carregar)
      setTimeout(() => {
        const updatedCache = settingsCache.get<Record<string, string>>('visual');
        if (updatedCache?.cor_fundo_noticias) {
          setNewsBgColor(updatedCache.cor_fundo_noticias);
        }
      }, 500);
    } catch (error) {
      console.error('Erro ao carregar cor de fundo das notícias:', error);
    }
  };

  const loadHeroImage = async () => {
    try {
      // Tentar carregar do cache primeiro
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');
      
      if (cachedVisual?.imagem_hero) {
        const imageUrl = cachedVisual.imagem_hero;
        const fullUrl = imageUrl.startsWith('http') 
          ? imageUrl 
          : imageUrl.startsWith('/') 
            ? imageUrl 
            : `/${imageUrl}`;
        console.log('Imagem do Hero carregada do cache:', fullUrl);
        setImageLoaded(false);
        setImageError(false);
        setHeroImage(fullUrl);
        
        // Pré-carregar a imagem
        const img = new Image();
        img.src = fullUrl;
        
        // Não fazer fetch aqui - deixar VisualProvider gerenciar
        // Apenas escutar eventos de atualização
        return;
      }
      
      // Se não houver cache, aguardar um pouco e tentar do cache novamente (deixar VisualProvider carregar)
      setTimeout(() => {
        const updatedCache = settingsCache.get<Record<string, string>>('visual');
        if (updatedCache?.imagem_hero) {
          const imageUrl = updatedCache.imagem_hero;
          const fullUrl = imageUrl.startsWith('http') 
            ? imageUrl 
            : imageUrl.startsWith('/') 
              ? imageUrl 
              : `/${imageUrl}`;
          console.log('Imagem do Hero carregada do cache (atualizado):', fullUrl);
          setImageLoaded(false);
          setImageError(false);
          setHeroImage(fullUrl);
          
          // Pré-carregar a imagem
          const img = new Image();
          img.src = fullUrl;
        } else {
          console.log('Nenhuma imagem do Hero encontrada nas configurações');
          setHeroImage('');
          setImageLoaded(false);
          setImageError(false);
        }
      }, 1000);
    } catch (error) {
      console.error('Erro ao carregar imagem do hero:', error);
      setImageError(true);
    }
  };

  const fetchNews = async () => {
    try {
      const res = await fetch('/api/news?limit=5&featured=true');
      const data = await res.json();
      setNews(data.news || []);
    } catch (error) {
      console.error('Erro ao buscar notícias:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section 
        className="relative min-h-[95vh] flex items-center overflow-hidden"
        style={{
          backgroundImage: heroImage && !imageError 
            ? `url(${heroImage})` 
            : 'linear-gradient(to bottom right, #0f172a, #1e293b, #0f172a)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
        }}
      >
        {/* Overlay mais claro para deixar a imagem mais visível */}
        {heroImage && !imageError ? (
          <div className="absolute inset-0 bg-gradient-to-br from-black/40 via-black/30 to-black/50"></div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-ro-dark/90 via-ro-dark-lighter/80 to-ro-dark/90"></div>
        )}
        
        {/* Section Divider - Degradê transparente no topo, sólido no final */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, 
              rgba(0, 0, 0, 0) 0%, 
              rgba(0, 0, 0, 0) 40%, 
              ${hexToRgba(newsBgColor, 0.3)} 70%, 
              ${hexToRgba(newsBgColor, 0.6)} 85%, 
              ${hexToRgba(newsBgColor, 1)} 100%)`,
          }}
        />

        {/* Conteúdo do Hero */}
        <div className="container mx-auto px-4 relative z-10 w-full">
          <div className="flex justify-end items-center min-h-[95vh] pr-4 lg:pr-12 xl:pr-24 2xl:pr-32">
            {/* Lado Direito - Formulário de Login e Imagem */}
            <div className="w-full max-w-md relative">
              {/* Imagem do lado direito (se configurada) - Posicionada fora da caixa no canto superior direito */}
              {heroRightImage && (
                <div className="absolute -top-6 -right-6 lg:-top-10 lg:-right-10 xl:-top-12 xl:-right-12 z-20">
                  <img
                    src={heroRightImage}
                    alt="Hero"
                    className="w-20 h-20 lg:w-28 lg:h-28 xl:w-32 xl:h-32 object-cover"
                  />
                </div>
              )}

              <div 
                className="backdrop-blur-md rounded-3xl p-8 border border-gray-700/50 shadow-2xl relative"
                style={{
                  backgroundColor: `${loginHeroColor}80`,
                }}
              >
                {/* Área do Usuário Logado ou Formulário de Login */}
                {authLoading ? (
                  <div className="text-center py-8">
                    <div className="text-gray-400">Carregando...</div>
                  </div>
                ) : user ? (
                  /* Área Restrita - Usuário Logado */
                  <>
                    <div className="text-center mb-6">
                      <h2 className="text-3xl font-heading text-white mb-2">Bem-vindo!</h2>
                      <p className="text-gray-400">Área Restrita</p>
                    </div>

                    <div className="space-y-4 mb-6">
                      {/* Informações do Usuário */}
                      <div className="bg-gray-700/50 rounded-2xl p-4 border border-gray-600/50">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Usuário:</span>
                            <span className="text-white font-medium">{user.username}</span>
                          </div>
                          {user.email && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-400">Email:</span>
                              <span className="text-white font-medium text-sm">{maskEmail(user.email)}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">VIP:</span>
                            <span className="text-yellow-500 font-medium">
                              {user.vip_days && user.vip_days > 0 ? `${user.vip_days} dias` : 'Não possui'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Botões de Ação */}
                      <div className="space-y-3">
                        <Link
                          href="/painel"
                          className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-4 rounded-2xl transition-colors flex items-center justify-center space-x-2"
                        >
                          <LayoutDashboard className="w-5 h-5" />
                          <span>Acessar Painel</span>
                        </Link>
                        <button
                          onClick={logout}
                          className="w-full bg-red-500/80 hover:bg-red-600 text-white font-bold py-3 px-4 rounded-2xl transition-colors flex items-center justify-center space-x-2"
                        >
                          <LogOut className="w-5 h-5" />
                          <span>Sair</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Formulário de Login */
                  <>
                    <div className="text-center mb-6">
                      <h2 className="text-3xl font-heading text-white mb-6">Login</h2>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                        <label htmlFor="hero-username" className="block text-sm font-medium text-gray-300 mb-2">
                          Usuário
                        </label>
                        <input
                          id="hero-username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full bg-gray-700/80 text-white px-4 py-3 rounded-2xl border border-gray-600/50 focus:border-yellow-500 focus:outline-none"
                          placeholder="Seu usuário"
                          required
                        />
                      </div>

                      <div>
                        <label htmlFor="hero-password" className="block text-sm font-medium text-gray-300 mb-2">
                          Senha
                        </label>
                        <input
                          id="hero-password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-gray-700/80 text-white px-4 py-3 rounded-2xl border border-gray-600/50 focus:border-yellow-500 focus:outline-none"
                          placeholder="••••••••"
                          required
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="flex items-center">
                          <input type="checkbox" className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500" />
                          <span className="ml-2 text-sm text-gray-400">Lembrar-me</span>
                        </label>
                        <Link href="/recuperar-senha" className="text-sm text-yellow-500 hover:text-yellow-400">
                          Esqueceu a senha?
                        </Link>
                      </div>

                      <button
                        type="submit"
                        disabled={loginLoading}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-4 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loginLoading ? 'Entrando...' : 'Entrar'}
                      </button>
                    </form>

                    <div className="mt-6 text-center">
                      <p className="text-gray-400">
                        Não tem uma conta?{' '}
                        <Link href="/cadastro" className="text-yellow-500 hover:text-yellow-400 font-medium">
                          Cadastre-se
                        </Link>
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Notícias */}
      <section 
        className="py-20 relative"
        style={{
          backgroundColor: newsBgColor,
        }}
      >
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-4xl font-heading text-yellow-500">Últimas Notícias</h2>
            <Link
              href="/noticias"
              className="text-yellow-500 hover:text-yellow-400 flex items-center"
            >
              Ver todas
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </div>
          {loading ? (
            <div className="text-center text-gray-400 py-12">Carregando notícias...</div>
          ) : news.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {news.map((item) => (
                <NewsCard key={item.id} news={item} />
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-12">
              Nenhuma notícia disponível no momento.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

