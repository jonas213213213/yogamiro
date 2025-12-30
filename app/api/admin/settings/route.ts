import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';
import { invalidateCache } from '@/lib/settings-cache';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const group = request.nextUrl.searchParams.get('group') || 'general';

    const result = await db.query(
      'SELECT key_name, value FROM settings WHERE group_name = ?',
      [group]
    ) as any;

    // mysql2 retorna [rows, fields]
    const rows = Array.isArray(result) ? result[0] : result;
    
    const settingsObj: Record<string, string> = {};
    if (Array.isArray(rows)) {
      rows.forEach((setting: any) => {
        settingsObj[setting.key_name] = setting.value || '';
      });
    }

    return NextResponse.json({ settings: settingsObj });

  } catch (error: any) {
    console.error('Erro ao buscar configurações:', error);
    
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return NextResponse.json({ 
        error: 'Tabela settings não encontrada',
        settings: {} 
      }, { status: 200 }); // Retornar objeto vazio em vez de erro
    }
    
    return NextResponse.json({ 
      error: 'Erro ao buscar configurações',
      settings: {} 
    }, { status: 200 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const { settings, group = 'general' } = await request.json();

    if (!settings || typeof settings !== 'object') {
      return NextResponse.json({ error: 'Settings inválido' }, { status: 400 });
    }

    // Salvar/atualizar cada configuração
    for (const [key, value] of Object.entries(settings)) {
      if (value !== null && value !== undefined && key) {
        try {
          await db.query(
            `INSERT INTO settings (key_name, value, group_name, type) 
             VALUES (?, ?, ?, 'string')
             ON DUPLICATE KEY UPDATE value = ?, updated_at = CURRENT_TIMESTAMP`,
            [key, String(value), group, String(value)]
          );
        } catch (dbError: any) {
          console.error(`Erro ao salvar setting ${key}:`, dbError.message);
          // Continuar salvando outras mesmo se uma falhar
        }
      }
    }

    // Invalidar cache da API de settings para que as mudanças sejam refletidas imediatamente
    invalidateCache();

    return NextResponse.json({ message: 'Configurações salvas com sucesso' });

  } catch (error: any) {
    console.error('Erro ao salvar configurações:', error);
    console.error('Stack:', error.stack);
    
    // Verificar se é erro de banco
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return NextResponse.json({ 
        error: 'Tabela settings não encontrada. Execute: npm run db:migrate' 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: 'Erro ao salvar configurações',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}

