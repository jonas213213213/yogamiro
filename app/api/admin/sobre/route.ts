import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';
import { invalidateCache } from '@/lib/settings-cache';

// Chaves de configuração da página Sobre
const SOBRE_KEYS = [
  'sobre_titulo',
  'sobre_descricao',
  'sobre_imagem_fundo',
  'sobre_rates_titulo',
  'sobre_rates_descricao',
  'sobre_valor1_titulo',
  'sobre_valor1_descricao',
  'sobre_valor1_imagem',
  'sobre_valor2_titulo',
  'sobre_valor2_descricao',
  'sobre_valor2_imagem',
  'sobre_valor3_titulo',
  'sobre_valor3_descricao',
  'sobre_valor3_imagem',
  'sobre_valor4_titulo',
  'sobre_valor4_descricao',
  'sobre_valor4_imagem',
  'sobre_espec_rates',
  'sobre_espec_nivel',
  'sobre_espec_episodios',
  'sobre_espec_pvp',
  'sobre_espec_woe',
  'sobre_espec_custom',
];

export async function GET(request: NextRequest) {
  try {
    // Buscar configurações da página Sobre (acesso público para leitura)
    const [settings] = await db.query(
      `SELECT key_name, value FROM settings WHERE group_name = 'sobre'`
    ) as any[];

    const sobre: Record<string, string> = {};
    
    // Inicializar com valores padrão se não existirem
    SOBRE_KEYS.forEach((key) => {
      const setting = settings.find((s: any) => s.key_name === key);
      sobre[key] = setting?.value || getDefaultValue(key);
    });

    return NextResponse.json({ sobre });

  } catch (error: any) {
    console.error('Erro ao buscar configurações da página Sobre:', error);
    // Retornar valores padrão em caso de erro
    const sobre: Record<string, string> = {};
    SOBRE_KEYS.forEach((key) => {
      sobre[key] = getDefaultValue(key);
    });
    return NextResponse.json({ sobre });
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

    const { sobre } = await request.json();

    if (!sobre || typeof sobre !== 'object') {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um objeto com as configurações.' },
        { status: 400 }
      );
    }

    // Salvar cada configuração individualmente
    for (const [key, value] of Object.entries(sobre)) {
      if (SOBRE_KEYS.includes(key) && value !== null && value !== undefined) {
        try {
          await db.query(
            `INSERT INTO settings (key_name, value, group_name, type, description) 
             VALUES (?, ?, 'sobre', 'string', ?)
             ON DUPLICATE KEY UPDATE value = ?, updated_at = CURRENT_TIMESTAMP`,
            [key, String(value), `Configuração: ${key}`, String(value)]
          );
        } catch (dbError: any) {
          console.error(`Erro ao salvar configuração ${key}:`, dbError);
        }
      }
    }

    // Invalidar cache
    invalidateCache();
    
    return NextResponse.json({ 
      message: 'Configurações salvas com sucesso',
      sobre 
    });

  } catch (error: any) {
    console.error('Erro ao salvar configurações da página Sobre:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao salvar configurações',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

function getDefaultValue(key: string): string {
  const defaults: Record<string, string> = {
    sobre_titulo: 'Sobre o YogamiRO',
    sobre_descricao: 'Um servidor privado de Ragnarok Online focado em proporcionar a melhor experiência possível, com sistema único de rates escolhíveis e uma comunidade ativa e acolhedora.',
    sobre_rates_titulo: 'Sistema Único de Rates Escolhíveis',
    sobre_rates_descricao: 'Escolha sua experiência ao criar seu personagem. Cada rate oferece uma progressão diferente com bônus progressivos exclusivos.',
    sobre_valor1_titulo: 'Conquistas que Valem a Pena',
    sobre_valor1_descricao: 'Itens raros, títulos exclusivos e progressão duradoura. Cada conquista no RagnaTrue tem significado e valor real.',
    sobre_valor2_titulo: 'Ambiente Justo e Estável',
    sobre_valor2_descricao: 'Servidor estável, anti-cheat eficiente e moderação justa. Transparência em todas as decisões administrativas.',
    sobre_valor3_titulo: 'Respeito à Comunidade',
    sobre_valor3_descricao: 'Ouvimos o feedback dos jogadores e valorizamos cada membro da comunidade. Ambiente respeitoso e inclusivo para todos.',
    sobre_valor4_titulo: 'Progressão Prazerosa',
    sobre_valor4_descricao: 'Sistema justo de rates com recompensas significativas. Sensação de conquista em cada nível alcançado.',
    sobre_espec_rates: 'IX Temporada, 25x, 50x, 100x',
    sobre_espec_nivel: '175 / 60 (Job)',
    sobre_espec_episodios: 'Atualizado regularmente',
    sobre_espec_pvp: 'Ativado e balanceado',
    sobre_espec_woe: 'Guerras de guild disponíveis',
    sobre_espec_custom: 'Instâncias e eventos exclusivos',
  };
  
  return defaults[key] || '';
}

