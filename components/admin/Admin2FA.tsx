'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Lock, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ADMIN_2FA_PASSWORD = '123123123';
const ADMIN_2FA_KEY = 'admin_2fa_verified';

interface Admin2FAProps {
  onVerified: () => void;
}

export default function Admin2FA({ onVerified }: Admin2FAProps) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    // Verificar se já está autenticado
    const verified = sessionStorage.getItem(ADMIN_2FA_KEY);
    if (verified === 'true') {
      onVerified();
    }
  }, [onVerified]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (password === ADMIN_2FA_PASSWORD) {
      // Salvar no sessionStorage com timestamp
      sessionStorage.setItem(ADMIN_2FA_KEY, 'true');
      sessionStorage.setItem(`${ADMIN_2FA_KEY}_timestamp`, Date.now().toString());
      toast.success('Autenticação 2FA aprovada!');
      onVerified();
    } else {
      setError('Senha de autenticação incorreta');
      setPassword('');
      toast.error('Senha incorreta');
    }

    setLoading(false);
  };

  const handleCancel = () => {
    router.push('/');
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-lg border border-gray-700 shadow-2xl max-w-md w-full p-8 relative">
        <button
          onClick={handleCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-500/20 rounded-full mb-4">
            <Shield className="w-8 h-8 text-yellow-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Autenticação 2 Fatores
          </h2>
          <p className="text-gray-400 text-sm">
            Para acessar o painel administrativo, é necessário confirmar sua identidade
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4" />
                <span>Senha de Autenticação</span>
              </div>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-yellow-500 focus:outline-none"
              placeholder="Digite a senha de autenticação"
              autoFocus
              required
            />
            {error && (
              <p className="mt-2 text-sm text-red-400">{error}</p>
            )}
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !password}
              className="flex-1 px-4 py-3 bg-yellow-500 hover:bg-yellow-600 text-black rounded-lg transition-colors font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Verificando...' : 'Verificar'}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-700">
          <p className="text-xs text-gray-500 text-center">
            Esta é uma camada adicional de segurança para proteger o painel administrativo
          </p>
        </div>
      </div>
    </div>
  );
}

