import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';
import { invalidateCache } from '@/lib/settings-cache';

// Mapeamento de cores disponíveis para customização
const COLOR_KEYS = [
  'background_principal',
  'background_principal_dark',
  'carousel_banners',
  'carousel_banners_dark',
  'sidebar',
  'sidebar_dark',
  'navtop',
  'navtop_dark',
  'side_menu_box',
  'side_menu_box_dark',
  'footer_color',
  'footer_color_dark',
  'bottom_navigation',
  'bottom_navigation_dark',
  'cor_icones_bottom_nav',
  'cor_saldo_navtop',
  'bg_botao_deposito_navtop',
  'texto_botao_deposito_navtop',
  'borda_botao_deposito_navtop',
  'bg_botao_login_navtop',
  'texto_botao_login_navtop',
  'borda_botao_login_navtop',
  'bg_botao_registro_navtop',
  'texto_botao_registro_navtop',
];

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    // Buscar todas as cores do grupo 'colors'
    const [settings] = await db.query(
      `SELECT key_name, value FROM settings WHERE group_name = 'colors'`
    ) as any[];

    const colors: Record<string, string> = {};
    
    // Inicializar com valores padrão se não existirem
    COLOR_KEYS.forEach((key) => {
      const setting = settings.find((s: any) => s.key_name === key);
      colors[key] = setting?.value || getDefaultColor(key);
    });

    return NextResponse.json({ colors });

  } catch (error: any) {
    console.error('Erro ao buscar cores:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar cores', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    const { colors } = await request.json();

    if (!colors || typeof colors !== 'object') {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um objeto com as cores.' },
        { status: 400 }
      );
    }

    // Salvar cada cor individualmente
    for (const [key, value] of Object.entries(colors)) {
      if (COLOR_KEYS.includes(key) && value !== null && value !== undefined) {
        try {
          await db.query(
            `INSERT INTO settings (key_name, value, group_name, type, description) 
             VALUES (?, ?, 'colors', 'string', ?)
             ON DUPLICATE KEY UPDATE value = ?, updated_at = CURRENT_TIMESTAMP`,
            [key, String(value), `Cor: ${key}`, String(value)]
          );
        } catch (dbError: any) {
          console.error(`Erro ao salvar cor ${key}:`, dbError);
        }
      }
    }

    // Invalidar cache da API de settings para que as mudanças sejam refletidas imediatamente
    invalidateCache();
    
    return NextResponse.json({ 
      message: 'Cores salvas com sucesso',
      colors 
    });

  } catch (error: any) {
    console.error('Erro ao salvar cores:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao salvar cores',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

function getDefaultColor(key: string): string {
  const defaults: Record<string, string> = {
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
  };
  
  return defaults[key] || '#000000';
}

