import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';
import { invalidateCache } from '@/lib/settings-cache';

// Chaves de configuração da página Downloads
const DOWNLOADS_KEYS = [
  'downloads_titulo',
  'downloads_instrucao_texto',
  'downloads_link1_nome',
  'downloads_link1_url',
  'downloads_link2_nome',
  'downloads_link2_url',
  'downloads_link3_nome',
  'downloads_link3_url',
  'downloads_instrucao1',
  'downloads_instrucao2',
  'downloads_instrucao3',
  'downloads_instrucao4',
  'downloads_instrucao_final',
  'downloads_imagem_personagem',
  'downloads_cor_fundo',
  'downloads_imagem_fundo',
  'downloads_cor_caixa_links',
];

export async function GET(request: NextRequest) {
  try {
    // Buscar configurações da página Downloads (acesso público para leitura)
    const [settings] = await db.query(
      `SELECT key_name, value FROM settings WHERE group_name = 'downloads'`
    ) as any[];

    const downloads: Record<string, string> = {};
    
    // Inicializar com valores padrão se não existirem
    DOWNLOADS_KEYS.forEach((key) => {
      const setting = settings.find((s: any) => s.key_name === key);
      downloads[key] = setting?.value || getDefaultValue(key);
    });

    return NextResponse.json({ downloads });

  } catch (error: any) {
    console.error('Erro ao buscar configurações da página Downloads:', error);
    // Retornar valores padrão em caso de erro
    const downloads: Record<string, string> = {};
    DOWNLOADS_KEYS.forEach((key) => {
      downloads[key] = getDefaultValue(key);
    });
    return NextResponse.json({ downloads });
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

    const { downloads } = await request.json();

    if (!downloads || typeof downloads !== 'object') {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um objeto com as configurações.' },
        { status: 400 }
      );
    }

    // Salvar cada configuração individualmente
    for (const [key, value] of Object.entries(downloads)) {
      if (DOWNLOADS_KEYS.includes(key) && value !== null && value !== undefined) {
        try {
          await db.query(
            `INSERT INTO settings (key_name, value, group_name, type, description) 
             VALUES (?, ?, 'downloads', 'string', ?)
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
      downloads 
    });

  } catch (error: any) {
    console.error('Erro ao salvar configurações da página Downloads:', error);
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
    downloads_titulo: 'Informações de Download',
    downloads_instrucao_texto: 'Ao baixar o arquivo RagnaTrue.zip, siga as instruções abaixo',
    downloads_link1_nome: 'Servidor Google Drive',
    downloads_link1_url: '#',
    downloads_link2_nome: 'Servidor MediaFire',
    downloads_link2_url: '#',
    downloads_link3_nome: 'Servidor Mega',
    downloads_link3_url: '#',
    downloads_instrucao1: 'Ao baixar o arquivo RagnaTrue.zip, localize-o na sua pasta de downloads.',
    downloads_instrucao2: 'Extraia o conteúdo para a pasta de sua preferência.',
    downloads_instrucao3: 'Abra o arquivo Atualizador RagnaTrue ABRA COMO ADMINISTRADOR.',
    downloads_instrucao4: 'Aguarde a atualização finalizar e inicie o jogo.',
    downloads_instrucao_final: 'Aproveite tudo que o RagnaTrue tem a oferecer!',
    downloads_imagem_personagem: '',
    downloads_cor_fundo: '#6b21a8',
    downloads_imagem_fundo: '',
    downloads_cor_caixa_links: '#7c3aed',
  };
  
  return defaults[key] || '';
}

