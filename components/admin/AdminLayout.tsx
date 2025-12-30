'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import Admin2FA from './Admin2FA';
import {
  LayoutDashboard,
  Settings,
  Users,
  FileText,
  Gift,
  Vote,
  UsersRound,
  Shield,
  Palette,
  Gamepad2,
  Coins,
  Scale,
  CreditCard,
  LogOut,
  Menu,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Download,
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const ADMIN_2FA_KEY = 'admin_2fa_verified';

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['configuracoes']);
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);
  const [checking2FA, setChecking2FA] = useState(true);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  useEffect(() => {
    // Se o usuário não for admin/mod, não precisa de 2FA
    if (user && user.role !== 'admin' && user.role !== 'mod') {
      setTwoFactorVerified(true);
      setChecking2FA(false);
      return;
    }

    // Se o usuário é admin/mod, verificar 2FA
    if (user && (user.role === 'admin' || user.role === 'mod')) {
      if (typeof window !== 'undefined') {
        const verified = sessionStorage.getItem(ADMIN_2FA_KEY);
        const lastLoginTime = sessionStorage.getItem('last_login_time');
        const currentTime = Date.now();
        
        // Se acabou de fazer login (últimos 10 segundos), sempre pedir 2FA novamente
        const justLoggedIn = lastLoginTime && (currentTime - parseInt(lastLoginTime)) < 10000;
        
        if (justLoggedIn || !verified) {
          // Limpar 2FA se acabou de fazer login para forçar nova autenticação
          if (justLoggedIn) {
            sessionStorage.removeItem(ADMIN_2FA_KEY);
            sessionStorage.removeItem(`${ADMIN_2FA_KEY}_timestamp`);
          }
          setTwoFactorVerified(false);
        } else {
          setTwoFactorVerified(true);
        }
      }
      setChecking2FA(false);
    } else if (!user) {
      // Se não há usuário, ainda está carregando
      setChecking2FA(true);
    } else {
      setChecking2FA(false);
    }
  }, [user]);

  const handle2FAVerified = () => {
    setTwoFactorVerified(true);
  };

  const toggleMenu = (menu: string) => {
    setExpandedMenus((prev) =>
      prev.includes(menu) ? prev.filter((m) => m !== menu) : [...prev, menu]
    );
  };

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Painel de Controle',
      icon: LayoutDashboard,
      href: '/admin',
      children: [],
    },
    {
      id: 'customizacao',
      label: 'Customização',
      icon: Palette,
      href: '/admin/customizacao',
      children: [],
    },
    {
      id: 'configuracoes',
      label: 'Configurações',
      icon: Settings,
      href: null,
      children: [
        {
          id: 'visual',
          label: 'Visual & Textos',
          icon: Palette,
          href: '/admin/configuracoes/visual',
        },
        {
          id: 'sobre',
          label: 'Página Info & Rates',
          icon: FileText,
          href: '/admin/configuracoes/sobre',
        },
        {
          id: 'downloads',
          label: 'Página Downloads',
          icon: Download,
          href: '/admin/configuracoes/downloads',
        },
        {
          id: 'bonus',
          label: 'Bônus VIP',
          icon: Coins,
          href: '/admin/configuracoes/bonus',
        },
        {
          id: 'limites',
          label: 'Limites & Regras',
          icon: Scale,
          href: '/admin/configuracoes/limites',
        },
        {
          id: 'pagamentos',
          label: 'Gateways de Pagamento',
          icon: CreditCard,
          href: '/admin/configuracoes/pagamentos',
        },
      ],
    },
    {
      id: 'noticias',
      label: 'Notícias & Eventos',
      icon: FileText,
      href: '/admin/noticias',
      children: [],
    },
    {
      id: 'loja',
      label: 'Loja Virtual',
      icon: Gift,
      href: '/admin/loja',
      children: [],
    },
    {
      id: 'votacao',
      label: 'Votação & Recompensas',
      icon: Vote,
      href: '/admin/votacao',
      children: [],
    },
    {
      id: 'seguranca',
      label: 'Segurança & Logs',
      icon: Shield,
      href: '/admin/seguranca',
      children: [],
    },
  ];

  const isActive = (href: string | null) => {
    if (!href) return false;
    if (href === '/admin') return pathname === '/admin';
    return pathname?.startsWith(href);
  };

  const isMenuExpanded = (menuId: string) => expandedMenus.includes(menuId);

  // Se ainda está verificando o 2FA ou carregando usuário, mostrar loading
  if (checking2FA) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400">Verificando autenticação...</div>
      </div>
    );
  }

  // Se o usuário é admin/mod e não passou pelo 2FA, mostrar tela de 2FA
  // Sempre pedir 2FA ao acessar o painel admin (mesmo que já tenha passado antes)
  if (user && (user.role === 'admin' || user.role === 'mod') && !twoFactorVerified) {
    return <Admin2FA onVerified={handle2FAVerified} />;
  }

  // Se não há usuário, redirecionar para login
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400">Redirecionando para login...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Top Bar */}
      <header className="bg-gray-800 border-b border-gray-700 h-16 flex items-center justify-between px-6 fixed top-0 left-0 right-0 z-40">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-300 hover:text-white lg:hidden"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <Link href="/admin" className="text-2xl font-bold text-yellow-500">
            YogamiRO
          </Link>
        </div>

        <div className="flex items-center space-x-4 flex-1 max-w-md mx-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Pesquisar..."
              className="w-full pl-10 pr-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-yellow-500"
            />
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <Link
            href="/"
            className="text-gray-300 hover:text-white transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </Link>
          <div className="w-10 h-10 rounded-full bg-yellow-500 flex items-center justify-center text-gray-900 font-bold">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <button
            onClick={() => {
              // Limpar 2FA ao fazer logout
              if (typeof window !== 'undefined') {
                sessionStorage.removeItem(ADMIN_2FA_KEY);
              }
              logout();
              router.push('/');
            }}
            className="text-gray-300 hover:text-red-400 transition-colors"
            title="Sair"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <div className="flex pt-16">
        {/* Sidebar */}
        <aside
          className={`bg-gray-800 w-64 min-h-[calc(100vh-4rem)] fixed left-0 top-16 transition-transform duration-300 z-30 overflow-y-auto ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 border-r border-gray-700`}
        >
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const hasChildren = item.children && item.children.length > 0;
              const expanded = isMenuExpanded(item.id);
              const active = isActive(item.href || '');

              return (
                <div key={item.id}>
                  {hasChildren ? (
                    <>
                      <button
                        onClick={() => toggleMenu(item.id)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                          expanded || active
                            ? 'bg-gray-700 text-yellow-500'
                            : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon size={20} />
                          <span className="font-medium">{item.label}</span>
                        </div>
                        {expanded ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                      </button>
                      {expanded && (
                        <div className="ml-4 mt-1 space-y-1">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const childActive = isActive(child.href || '');
                            return (
                              <Link
                                key={child.id}
                                href={child.href || '#'}
                                className={`flex items-center space-x-3 px-4 py-2 rounded-lg transition-colors ${
                                  childActive
                                    ? 'bg-yellow-500 text-gray-900 font-medium'
                                    : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                                }`}
                              >
                                <ChildIcon size={18} />
                                <span>{child.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link
                      href={item.href || '#'}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        active
                          ? 'bg-yellow-500 text-gray-900 font-medium'
                          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                    >
                      <Icon size={20} />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main
          className={`flex-1 transition-all duration-300 ${
            sidebarOpen ? 'lg:ml-64' : 'lg:ml-0'
          }`}
        >
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

