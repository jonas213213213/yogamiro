import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const [settings] = await db.query(
      `SELECT key_name, value FROM settings 
       WHERE group_name = 'rates' 
       ORDER BY key_name`
    ) as any[];

    // Organizar por rate type
    const rates = {
      ix: {
        exp: parseInt(settings.find((s: any) => s.key_name === 'rate_ix_exp')?.value || '1'),
        job: parseInt(settings.find((s: any) => s.key_name === 'rate_ix_job')?.value || '1'),
        drop: parseInt(settings.find((s: any) => s.key_name === 'rate_ix_drop')?.value || '1'),
      },
      '25x': {
        exp: parseInt(settings.find((s: any) => s.key_name === 'rate_25x_exp')?.value || '25'),
        job: parseInt(settings.find((s: any) => s.key_name === 'rate_25x_job')?.value || '25'),
        drop: parseInt(settings.find((s: any) => s.key_name === 'rate_25x_drop')?.value || '25'),
      },
      '50x': {
        exp: parseInt(settings.find((s: any) => s.key_name === 'rate_50x_exp')?.value || '50'),
        job: parseInt(settings.find((s: any) => s.key_name === 'rate_50x_job')?.value || '50'),
        drop: parseInt(settings.find((s: any) => s.key_name === 'rate_50x_drop')?.value || '50'),
      },
      '100x': {
        exp: parseInt(settings.find((s: any) => s.key_name === 'rate_100x_exp')?.value || '100'),
        job: parseInt(settings.find((s: any) => s.key_name === 'rate_100x_job')?.value || '100'),
        drop: parseInt(settings.find((s: any) => s.key_name === 'rate_100x_drop')?.value || '100'),
      },
    };

    return NextResponse.json({ rates });

  } catch (error: any) {
    // Se MySQL não estiver disponível, retornar valores padrão
    console.error('Erro ao buscar rates (MySQL não disponível):', error.message);
    return NextResponse.json({
      rates: {
        ix: { exp: 1, job: 1, drop: 1 },
        '25x': { exp: 25, job: 25, drop: 25 },
        '50x': { exp: 50, job: 50, drop: 50 },
        '100x': { exp: 100, job: 100, drop: 100 },
      },
    });
  }
}

