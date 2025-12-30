'use client';

import { useState, useEffect } from 'react';
import { Save, Palette, ChevronDown, ChevronUp } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface ColorConfig {
  background_principal: string;
  background_principal_dark: string;
  carousel_banners: string;
  carousel_banners_dark: string;
  sidebar: string;
  sidebar_dark: string;
  navtop: string;
  navtop_dark: string;
  side_menu_box: string;
  side_menu_box_dark: string;
  footer_color: string;
  footer_color_dark: string;
  bottom_navigation: string;
  bottom_navigation_dark: string;
  cor_icones_bottom_nav: string;
  cor_saldo_navtop: string;
  bg_botao_deposito_navtop: string;
  texto_botao_deposito_navtop: string;
  borda_botao_deposito_navtop: string;
  bg_botao_login_navtop: string;
  texto_botao_login_navtop: string;
  borda_botao_login_navtop: string;
  bg_botao_registro_navtop: string;
  texto_botao_registro_navtop: string;
}

interface ColorGroup {
  title: string;
  description: string;
  colors: Array<{
    key: keyof ColorConfig;
    label: string;
  }>;
}

const colorGroups: ColorGroup[] = [
  {
    title: 'Background Principal',
    description: 'Cores de fundo principais do site',
    colors: [
      { key: 'background_principal', label: 'Background Principal' },
      { key: 'background_principal_dark', label: 'Background Principal (Dark)' },
      { key: 'carousel_banners', label: 'Carousel de Banners' },
      { key: 'carousel_banners_dark', label: 'Carousel de Banners (Dark)' },
    ],
  },
  {
    title: 'Navegação e Layout',
    description: 'Cores da barra de navegação, sidebar e rodapé',
    colors: [
      { key: 'navtop', label: 'Barra Superior (NavTop)' },
      { key: 'navtop_dark', label: 'Barra Superior (Dark)' },
      { key: 'sidebar', label: 'Sidebar' },
      { key: 'sidebar_dark', label: 'Sidebar (Dark)' },
      { key: 'side_menu_box', label: 'Caixa do Menu Lateral' },
      { key: 'side_menu_box_dark', label: 'Caixa do Menu Lateral (Dark)' },
      { key: 'footer_color', label: 'Rodapé' },
      { key: 'footer_color_dark', label: 'Rodapé (Dark)' },
      { key: 'bottom_navigation', label: 'Navegação Inferior' },
      { key: 'bottom_navigation_dark', label: 'Navegação Inferior (Dark)' },
    ],
  },
  {
    title: 'Elementos Especiais',
    description: 'Cores de ícones e elementos especiais',
    colors: [
      { key: 'cor_icones_bottom_nav', label: 'Ícones da Navegação Inferior' },
      { key: 'cor_saldo_navtop', label: 'Cor do Saldo no NavTop' },
    ],
  },
  {
    title: 'Botões',
    description: 'Cores dos botões do site',
    colors: [
      { key: 'bg_botao_deposito_navtop', label: 'Fundo - Botão Depósito' },
      { key: 'texto_botao_deposito_navtop', label: 'Texto - Botão Depósito' },
      { key: 'borda_botao_deposito_navtop', label: 'Borda - Botão Depósito' },
      { key: 'bg_botao_login_navtop', label: 'Fundo - Botão Login' },
      { key: 'texto_botao_login_navtop', label: 'Texto - Botão Login' },
      { key: 'borda_botao_login_navtop', label: 'Borda - Botão Login' },
      { key: 'bg_botao_registro_navtop', label: 'Fundo - Botão Registro' },
      { key: 'texto_botao_registro_navtop', label: 'Texto - Botão Registro' },
    ],
  },
];

export default function CustomizacaoPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['background', 'navegacao']);
  const [colors, setColors] = useState<ColorConfig>({
    background_principal: '#0f172a',
    background_principal_dark: '#0f172a',
    carousel_banners: '#1A191A',
    carousel_banners_dark: '#1A191A',
    sidebar: '#1f2937',
    sidebar_dark: '#1f2937',
    navtop: '#0f172a',
    navtop_dark: '#0f172a',
    side_menu_box: '#2f3033',
    side_menu_box_dark: '#2f3033',
    footer_color: '#1e293b',
    footer_color_dark: '#1e293b',
    bottom_navigation: '#000000',
    bottom_navigation_dark: '#000000',
    cor_icones_bottom_nav: '#4d9e5e',
    cor_saldo_navtop: '#4d9e5e',
    bg_botao_deposito_navtop: '#4d9e5e',
    texto_botao_deposito_navtop: '#1A191A',
    borda_botao_deposito_navtop: 'transparent',
    bg_botao_login_navtop: '#4d9e5e',
    texto_botao_login_navtop: '#ffffff',
    borda_botao_login_navtop: 'transparent',
    bg_botao_registro_navtop: 'transparent',
    texto_botao_registro_navtop: '#ffffff',
  });

  useEffect(() => {
    loadColors();
  }, []);

  const loadColors = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/customizacao');
      if (res.data.colors) {
        setColors({ ...colors, ...res.data.colors });
      }
    } catch (error: any) {
      console.error('Erro ao carregar cores:', error);
      toast.error('Erro ao carregar cores');
    } finally {
      setLoading(false);
    }
  };

  const handleColorChange = (key: keyof ColorConfig, value: string) => {
    setColors((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await axios.post('/api/admin/customizacao', { colors });
      
      // Aplicar cores imediatamente no DOM antes de recarregar
      if (response.data.colors) {
        const root = document.documentElement;
        const cssMap: Record<string, string> = {
          background_principal: '--color-bg-main',
          background_principal_dark: '--color-bg-main-dark',
          carousel_banners: '--color-carousel-banners',
          carousel_banners_dark: '--color-carousel-banners-dark',
          sidebar: '--color-sidebar',
          sidebar_dark: '--color-sidebar-dark',
          navtop: '--color-navtop',
          navtop_dark: '--color-navtop-dark',
          side_menu_box: '--color-side-menu-box',
          side_menu_box_dark: '--color-side-menu-box-dark',
          footer_color: '--color-footer',
          footer_color_dark: '--color-footer-dark',
          bottom_navigation: '--color-bottom-nav',
          bottom_navigation_dark: '--color-bottom-nav-dark',
          cor_icones_bottom_nav: '--color-icons-bottom-nav',
          cor_saldo_navtop: '--color-saldo-navtop',
          bg_botao_deposito_navtop: '--color-btn-deposit-bg',
          texto_botao_deposito_navtop: '--color-btn-deposit-text',
          borda_botao_deposito_navtop: '--color-btn-deposit-border',
          bg_botao_login_navtop: '--color-btn-login-bg',
          texto_botao_login_navtop: '--color-btn-login-text',
          borda_botao_login_navtop: '--color-btn-login-border',
          bg_botao_registro_navtop: '--color-btn-register-bg',
          texto_botao_registro_navtop: '--color-btn-register-text',
        };

        Object.entries(response.data.colors).forEach(([key, value]) => {
          if (value && typeof value === 'string' && value.trim() !== '') {
            const cssVar = cssMap[key];
            if (cssVar) {
              root.style.setProperty(cssVar, value.trim());
            }
          }
        });
      }
      
      toast.success('Cores salvas com sucesso!');
      
      // Atualizar cache do cliente imediatamente
      try {
        const { settingsCache } = await import('@/lib/settings-cache-client');
        settingsCache.set('colors', colors, 10 * 60 * 1000);
      } catch (error) {
        console.error('Erro ao atualizar cache:', error);
      }
      
      // Recarregar cores para garantir sincronização
      await loadColors();
      
      // Disparar eventos para recarregar cores no site
      window.dispatchEvent(new Event('colors-saved'));
      window.dispatchEvent(new Event('color-updated'));
      
      // Aguardar um pouco e disparar novamente para garantir que todos os componentes atualizaram
      setTimeout(() => {
        window.dispatchEvent(new Event('color-updated'));
        window.dispatchEvent(new Event('colors-loaded'));
      }, 300);
      
      setTimeout(() => {
        window.dispatchEvent(new Event('color-updated'));
      }, 1000);
    } catch (error: any) {
      console.error('Erro ao salvar cores:', error);
      toast.error('Erro ao salvar cores. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const toggleGroup = (groupTitle: string) => {
    setExpandedGroups((prev) =>
      prev.includes(groupTitle)
        ? prev.filter((g) => g !== groupTitle)
        : [...prev, groupTitle]
    );
  };

  const ColorInput = ({ 
    label, 
    colorKey 
  }: { 
    label: string; 
    colorKey: keyof ColorConfig;
  }) => {
    const value = colors[colorKey] || '';
    
    return (
      <div className="flex items-center justify-between py-3 border-b border-gray-700 last:border-b-0">
        <label className="text-sm text-gray-300 flex-1">{label}</label>
        <div className="flex items-center space-x-3">
          <input
            type="text"
            value={value}
            onChange={(e) => handleColorChange(colorKey, e.target.value)}
            placeholder="#000000"
            className="w-32 px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:border-yellow-500 text-sm"
          />
          <input
            type="color"
            value={value || '#000000'}
            onChange={(e) => handleColorChange(colorKey, e.target.value)}
            className="w-12 h-12 rounded border-2 border-gray-600 cursor-pointer"
          />
          <div
            className="w-12 h-12 rounded border-2 border-gray-600"
            style={{ backgroundColor: value || '#000000' }}
          />
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Carregando cores...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
          <Palette className="w-8 h-8 text-yellow-500" />
          Customização de Cores
        </h1>
        <p className="text-gray-400">
          Personalize as cores do seu site. As alterações são aplicadas em tempo real.
        </p>
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        {colorGroups.map((group, index) => {
          const isExpanded = expandedGroups.includes(group.title);
          
          return (
            <div key={index} className={index > 0 ? 'border-t border-gray-700' : ''}>
              <button
                onClick={() => toggleGroup(group.title)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-750 transition-colors"
              >
                <div>
                  <h3 className="text-lg font-semibold text-white">{group.title}</h3>
                  <p className="text-sm text-gray-400 mt-1">{group.description}</p>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>
              
              {isExpanded && (
                <div className="px-6 pb-6 space-y-2">
                  {group.colors.map((color) => (
                    <ColorInput
                      key={color.key}
                      label={color.label}
                      colorKey={color.key}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Botão Salvar */}
        <div className="border-t border-gray-700 px-6 py-4 bg-gray-750">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-3 bg-yellow-500 text-gray-900 font-medium rounded-lg hover:bg-yellow-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Salvando...' : 'Salvar Todas as Cores'}</span>
          </button>
        </div>
      </div>

      <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          <strong>Dica:</strong> As cores são aplicadas automaticamente no site. 
          Você pode testar as alterações antes de salvar. Após salvar, as cores serão 
          aplicadas para todos os visitantes do site.
        </p>
      </div>
    </div>
  );
}

