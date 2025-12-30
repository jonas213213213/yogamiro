import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticate } from '@/lib/middleware';

export async function POST(request: NextRequest) {
  try {
    const { download_link, download_name } = await request.json();
    
    // Tentar obter usuário (opcional)
    let userId = null;
    try {
      const user = await authenticate(request);
      if (user) {
        userId = user.userId;
      }
    } catch (error) {
      // Usuário não autenticado, continuar sem user_id
    }

    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    const userAgent = request.headers.get('user-agent') || '';

    // Registrar o download
    await db.query(
      `INSERT INTO downloads (ip_address, user_id, download_link, download_name, user_agent) 
       VALUES (?, ?, ?, ?, ?)`,
      [ip, userId, download_link, download_name || null, userAgent]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erro ao registrar download:', error);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}


