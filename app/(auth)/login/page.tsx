'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginBgImage, setLoginBgImage] = useState<string>('');
  const { login, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/painel';

  // Carregar imagem de fundo
  useEffect(() => {
    loadLoginBgImage();
  }, []);

  // Escutar mudanças de configurações visuais
  useEffect(() => {
    const handleVisualUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<any>;
      if (customEvent.detail?.imagem_fundo_login) {
        const imageUrl = customEvent.detail.imagem_fundo_login;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        setLoginBgImage(fullUrl);
      }
    };

    window.addEventListener('visual-updated', handleVisualUpdate);
    window.addEventListener('visual-settings-updated', handleVisualUpdate);

    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate);
    };
  }, []);

  const loadLoginBgImage = async () => {
    try {
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');

      if (cachedVisual?.imagem_fundo_login) {
        const imageUrl = cachedVisual.imagem_fundo_login;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        setLoginBgImage(fullUrl);
        return;
      }
    } catch (error) {
      console.error('Erro ao carregar imagem de fundo do login:', error);
    }

    // Fallback: buscar da API
    try {
      const res = await fetch('/api/settings?group=visual');
      const data = await res.json();
      // A API retorna { settings: {...} }
      const settings = data.settings || data;
      if (settings.imagem_fundo_login) {
        const imageUrl = settings.imagem_fundo_login;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        setLoginBgImage(fullUrl);
      }
    } catch (error) {
      console.error('Erro ao buscar imagem de fundo do login:', error);
    }
  };

  // Se já estiver logado, redirecionar
  useEffect(() => {
    if (user) {
      if (redirect) {
        router.push(redirect);
      } else {
        router.push('/painel');
      }
    }
  }, [user, redirect, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const success = await login(username, password);
    setLoading(false);
    if (success) {
      // O redirecionamento será feito pelo useEffect acima
      if (redirect) {
        router.push(redirect);
      } else {
        router.push('/painel');
      }
    }
  };

  const backgroundStyle: React.CSSProperties = {
    backgroundColor: '#0f172a', // bg-ro-dark padrão
  };

  if (loginBgImage) {
    const imageUrl = loginBgImage.startsWith('http')
      ? loginBgImage
      : loginBgImage.startsWith('/')
      ? loginBgImage
      : `/${loginBgImage}`;
    backgroundStyle.backgroundImage = `url(${imageUrl})`;
    backgroundStyle.backgroundSize = 'cover';
    backgroundStyle.backgroundPosition = 'center';
    backgroundStyle.backgroundRepeat = 'no-repeat';
    backgroundStyle.backgroundAttachment = 'fixed';
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-20 relative" style={backgroundStyle}>
      {/* Overlay escuro para melhorar legibilidade */}
      {loginBgImage && (
        <div className="absolute inset-0 bg-black/60"></div>
      )}
      <div className="max-w-md w-full mx-4 relative z-10">
        <div className="bg-ro-dark-lighter/50 backdrop-blur-md rounded-3xl p-8 border border-gray-700/50 shadow-xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-heading text-white mb-6">Login</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">
                Usuário
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-700/80 text-white px-4 py-3 rounded-2xl border border-gray-600/50 focus:border-yellow-500 focus:outline-none"
                placeholder="Seu usuário"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                Senha
              </label>
              <input
                id="password"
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
              disabled={loading}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-4 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Entrando...' : 'Entrar'}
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
        </div>
      </div>
    </div>
  );
}

