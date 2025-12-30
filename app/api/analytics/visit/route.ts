import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { page_path, referrer } = await request.json();
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    const userAgent = request.headers.get('user-agent') || '';

    // Verificar se já existe uma visita única deste IP nas últimas 24 horas
    const [existingVisits] = await db.query(
      `SELECT COUNT(*) as count FROM site_visits 
       WHERE ip_address = ? 
       AND is_unique = 1 
       AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
      [ip]
    ) as any[];

    const isUnique = (existingVisits as any[])[0]?.count === 0;

    // Registrar a visita
    await db.query(
      `INSERT INTO site_visits (ip_address, user_agent, page_path, referrer, is_unique) 
       VALUES (?, ?, ?, ?, ?)`,
      [ip, userAgent, page_path || '/', referrer || null, isUnique]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erro ao registrar visita:', error);
    // Não retornar erro para não quebrar a experiência do usuário
    return NextResponse.json({ success: false }, { status: 200 });
  }
}


