'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import axios from 'axios';

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string, sex: string, birthdate: string, referralCode?: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await axios.get('/api/auth/me', {
        withCredentials: true,
      });
      setUser(res.data.user);
    } catch (error: any) {
      // Se for 401 (não autenticado), é normal - não é erro
      // Se for 503 (servidor indisponível), também não é erro crítico para o frontend
      if (error.response?.status === 401 || error.response?.status === 503) {
        setUser(null);
      } else {
        console.error('Erro ao verificar autenticação:', error);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const res = await axios.post('/api/auth/login', { username, password }, {
        withCredentials: true,
      });
      setUser(res.data.user);
      
      // Limpar 2FA ao fazer login para sempre pedir novamente
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('admin_2fa_verified');
        sessionStorage.removeItem('admin_2fa_verified_timestamp');
        // Salvar timestamp do login para detectar acesso recente
        sessionStorage.setItem('last_login_time', Date.now().toString());
      }
      
      toast.success('Login realizado com sucesso!');
      router.push('/painel');
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao fazer login');
      return false;
    }
  };

  const register = async (
    username: string,
    email: string,
    password: string,
    sex: string,
    birthdate: string,
    referralCode?: string
  ): Promise<boolean> => {
    try {
      const res = await axios.post(
        '/api/auth/register',
        { username, email, password, sex, birthdate, referral_code: referralCode },
        { withCredentials: true }
      );
      setUser(res.data.user);
      toast.success('Conta criada com sucesso!');
      router.push('/painel');
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao criar conta');
      return false;
    }
  };

  const logout = async () => {
    try {
      await axios.post('/api/auth/logout', {}, { withCredentials: true });
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
    setUser(null);
    router.push('/');
    toast.success('Logout realizado com sucesso!');
  };

  const refreshUser = async () => {
    try {
      const res = await axios.get('/api/auth/me', {
        withCredentials: true,
      });
      setUser(res.data.user);
    } catch (error) {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}

