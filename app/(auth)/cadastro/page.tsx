'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { UserPlus } from 'lucide-react';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sex, setSex] = useState('M');
  const [birthdate, setBirthdate] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [registerBgImage, setRegisterBgImage] = useState<string>('');
  const { register } = useAuth();
  const router = useRouter();

  // Carregar imagem de fundo
  useEffect(() => {
    loadRegisterBgImage();
  }, []);

  // Escutar mudanças de configurações visuais
  useEffect(() => {
    const handleVisualUpdate = async (event: Event) => {
      const customEvent = event as CustomEvent<any>;
      console.log('Evento visual recebido na página de cadastro:', customEvent.detail);
      if (customEvent.detail?.imagem_fundo_cadastro) {
        const imageUrl = customEvent.detail.imagem_fundo_cadastro;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        console.log('Atualizando imagem de fundo do cadastro:', fullUrl);
        setRegisterBgImage(fullUrl);
        
        // Atualizar cache também
        try {
          const { settingsCache } = await import('@/lib/settings-cache-client');
          const currentCache = settingsCache.get<Record<string, string>>('visual') || {};
          settingsCache.set('visual', { ...currentCache, imagem_fundo_cadastro: imageUrl }, 10 * 60 * 1000);
        } catch (cacheError) {
          console.error('Erro ao atualizar cache:', cacheError);
        }
      }
    };

    window.addEventListener('visual-updated', handleVisualUpdate);
    window.addEventListener('visual-settings-updated', handleVisualUpdate);

    return () => {
      window.removeEventListener('visual-updated', handleVisualUpdate);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate);
    };
  }, []);

  const loadRegisterBgImage = async () => {
    try {
      const { settingsCache } = await import('@/lib/settings-cache-client');
      const cachedVisual = settingsCache.get<Record<string, string>>('visual');

      if (cachedVisual?.imagem_fundo_cadastro) {
        const imageUrl = cachedVisual.imagem_fundo_cadastro;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        setRegisterBgImage(fullUrl);
        console.log('Imagem de fundo do cadastro carregada do cache:', fullUrl);
        return;
      }
    } catch (error) {
      console.error('Erro ao carregar imagem de fundo do cadastro do cache:', error);
    }

    // Fallback: buscar da API
    try {
      const res = await fetch('/api/settings?group=visual');
      const data = await res.json();
      // A API retorna { settings: {...} }
      const settings = data.settings || data;
      if (settings.imagem_fundo_cadastro) {
        const imageUrl = settings.imagem_fundo_cadastro;
        const fullUrl = imageUrl.startsWith('http')
          ? imageUrl
          : imageUrl.startsWith('/')
          ? imageUrl
          : `/${imageUrl}`;
        setRegisterBgImage(fullUrl);
        console.log('Imagem de fundo do cadastro carregada da API:', fullUrl);
        
        // Atualizar cache
        try {
          const { settingsCache } = await import('@/lib/settings-cache-client');
          settingsCache.set('visual', settings, 10 * 60 * 1000);
        } catch (cacheError) {
          console.error('Erro ao atualizar cache:', cacheError);
        }
      } else {
        console.log('Nenhuma imagem de fundo de cadastro encontrada nas configurações');
      }
    } catch (error) {
      console.error('Erro ao buscar imagem de fundo do cadastro:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      alert('As senhas não coincidem');
      return;
    }

    if (password.length < 6) {
      alert('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    if (!birthdate) {
      alert('Data de nascimento é obrigatória');
      return;
    }

    setLoading(true);
    const success = await register(
      username,
      email,
      password,
      sex,
      birthdate,
      referralCode
    );
    setLoading(false);
    
    if (success) {
      router.push('/painel');
    }
  };

  const backgroundStyle: React.CSSProperties = {
    backgroundColor: '#0f172a', // bg-ro-dark padrão
  };

  if (registerBgImage) {
    const imageUrl = registerBgImage.startsWith('http')
      ? registerBgImage
      : registerBgImage.startsWith('/')
      ? registerBgImage
      : `/${registerBgImage}`;
    backgroundStyle.backgroundImage = `url(${imageUrl})`;
    backgroundStyle.backgroundSize = 'cover';
    backgroundStyle.backgroundPosition = 'center';
    backgroundStyle.backgroundRepeat = 'no-repeat';
    backgroundStyle.backgroundAttachment = 'fixed';
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-20 relative" style={backgroundStyle}>
      {/* Overlay escuro para melhorar legibilidade */}
      {registerBgImage && (
        <div className="absolute inset-0 bg-black/60"></div>
      )}
      <div className="max-w-md w-full mx-4 relative z-10">
        <div className="bg-ro-dark-lighter rounded-lg p-8 shadow-xl">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-500 rounded-full mb-4">
              <UserPlus className="w-8 h-8 text-black" />
            </div>
            <h1 className="text-3xl font-heading text-white mb-2">Cadastro</h1>
            <p className="text-gray-400">Crie sua conta gratuitamente</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="seu_username"
                required
                minLength={3}
                maxLength={20}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="seu@email.com"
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
                className="input-field"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
                Confirmar Senha
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="sex" className="block text-sm font-medium text-gray-300 mb-2">
                  Sexo
                </label>
                <select
                  id="sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  className="input-field"
                  required
                >
                  <option value="M">Masculino</option>
                  <option value="F">Feminino</option>
                  <option value="S">Secreto</option>
                </select>
              </div>

              <div>
                <label htmlFor="birthdate" className="block text-sm font-medium text-gray-300 mb-2">
                  Data de Nascimento
                </label>
                <input
                  id="birthdate"
                  type="date"
                  value={birthdate}
                  onChange={(e) => setBirthdate(e.target.value)}
                  className="input-field"
                  required
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            <div>
              <label htmlFor="referralCode" className="block text-sm font-medium text-gray-300 mb-2">
                Código de Referência (Opcional)
              </label>
              <input
                id="referralCode"
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                className="input-field"
                placeholder="Código de indicação"
              />
            </div>

            <div>
              <label className="flex items-start">
                <input type="checkbox" className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500 mt-1" required />
                <span className="ml-2 text-sm text-gray-400">
                  Aceito os{' '}
                  <Link href="/termos" className="text-yellow-500 hover:text-yellow-400">
                    Termos de Uso
                  </Link>
                  {' '}e{' '}
                  <Link href="/privacidade" className="text-yellow-500 hover:text-yellow-400">
                    Política de Privacidade
                  </Link>
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400">
              Já tem uma conta?{' '}
              <Link href="/login" className="text-yellow-500 hover:text-yellow-400 font-medium">
                Faça login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

