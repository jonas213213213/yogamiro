import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';
import { invalidateCache } from '@/lib/settings-cache';

export async function GET(request: NextRequest) {
  try {
    // Buscar configurações detalhadas dos rates
    const [settings] = await db.query(
      `SELECT key_name, value FROM settings WHERE group_name = 'rates_detailed'`
    ) as any[];

    const rates: Record<string, any> = {};
    
    // Organizar por rate key
    settings.forEach((setting: any) => {
      const key = setting.key_name.replace('rate_', '').split('_')[0];
      const field = setting.key_name.replace(`rate_${key}_`, '');
      
      if (!rates[key]) {
        rates[key] = {};
      }
      
      // Tentar fazer parse se for JSON, senão usar valor direto
      try {
        rates[key][field] = JSON.parse(setting.value);
      } catch {
        rates[key][field] = setting.value;
      }
    });

    return NextResponse.json({ rates });

  } catch (error: any) {
    console.error('Erro ao buscar rates detalhados:', error);
    return NextResponse.json({ rates: {} });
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

    const { rates } = await request.json();

    if (!rates || typeof rates !== 'object') {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um objeto com as configurações dos rates.' },
        { status: 400 }
      );
    }

    // Salvar cada configuração individualmente
    for (const [rateKey, rateData] of Object.entries(rates)) {
      if (typeof rateData === 'object' && rateData !== null) {
        for (const [field, value] of Object.entries(rateData)) {
          try {
            const keyName = `rate_${rateKey}_${field}`;
            const valueStr = typeof value === 'object' ? JSON.stringify(value) : String(value);
            
            await db.query(
              `INSERT INTO settings (key_name, value, group_name, type, description) 
               VALUES (?, ?, 'rates_detailed', 'string', ?)
               ON DUPLICATE KEY UPDATE value = ?, updated_at = CURRENT_TIMESTAMP`,
              [keyName, valueStr, `Rate ${rateKey} - ${field}`, valueStr]
            );
          } catch (dbError: any) {
            console.error(`Erro ao salvar rate ${rateKey}.${field}:`, dbError);
          }
        }
      }
    }

    // Invalidar cache
    invalidateCache();
    
    return NextResponse.json({ 
      message: 'Rates detalhados salvos com sucesso',
      rates 
    });

  } catch (error: any) {
    console.error('Erro ao salvar rates detalhados:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao salvar rates detalhados',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}


