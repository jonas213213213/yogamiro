import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const { vote_site_id, username } = await request.json();

    if (!vote_site_id || !username) {
      return NextResponse.json(
        { error: 'ID do site de votação e username são obrigatórios' },
        { status: 400 }
      );
    }

    // Buscar informações do site de votação
    const [sites] = await db.query(
      'SELECT * FROM vote_sites WHERE id = ? AND active = 1',
      [vote_site_id]
    ) as any[];

    if (!sites || sites.length === 0) {
      return NextResponse.json(
        { error: 'Site de votação não encontrado ou inativo' },
        { status: 404 }
      );
    }

    const voteSite = sites[0];

    // Obter IP do usuário
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';

    // Verificar cooldown - buscar último voto do usuário neste site usando vote_log_celio
    const [lastVotes] = await db.query(
      `SELECT data FROM vote_log_celio 
       WHERE account_id = ? AND site_id = ? 
       ORDER BY data DESC LIMIT 1`,
      [user.userId, vote_site_id]
    ) as any[];

    if (lastVotes && lastVotes.length > 0) {
      const lastVote = new Date(lastVotes[0].data);
      const now = new Date();
      const hoursSinceLastVote = (now.getTime() - lastVote.getTime()) / (1000 * 60 * 60);

      if (hoursSinceLastVote < voteSite.cooldown_hours) {
        const hoursRemaining = Math.ceil(voteSite.cooldown_hours - hoursSinceLastVote);
        return NextResponse.json(
          { 
            error: `Você já votou recentemente. Aguarde ${hoursRemaining} hora(s) antes de votar novamente.`,
            cooldown_remaining: hoursRemaining,
          },
          { status: 429 }
        );
      }
    }

    // Registrar o voto na tabela vote_log_celio
    await db.query(
      `INSERT INTO vote_log_celio (account_id, site_id, ip, data, pontos) 
       VALUES (?, ?, ?, NOW(), ?)`,
      [user.userId, vote_site_id, ip, voteSite.reward_points || 10]
    );

    // Adicionar pontos ao usuário usando vote_pontos_celio
    try {
      // Verificar se já existe registro de pontos
      const [existingPoints] = await db.query(
        'SELECT pontos FROM vote_pontos_celio WHERE account_id = ?',
        [user.userId]
      ) as any[];

      if (existingPoints && existingPoints.length > 0) {
        // Atualizar pontos existentes
        await db.query(
          'UPDATE vote_pontos_celio SET pontos = pontos + ? WHERE account_id = ?',
          [voteSite.reward_points || 10, user.userId]
        );
      } else {
        // Criar novo registro de pontos
        await db.query(
          'INSERT INTO vote_pontos_celio (account_id, pontos) VALUES (?, ?)',
          [user.userId, voteSite.reward_points || 10]
        );
      }
    } catch (pointsError: any) {
      console.error('Erro ao adicionar pontos:', pointsError);
      // Continuar mesmo se houver erro ao adicionar pontos
    }

    return NextResponse.json({
      success: true,
      message: 'Voto registrado com sucesso! Pontos adicionados à sua conta.',
      points_awarded: voteSite.reward_points || 10,
      vote_url: voteSite.url,
    });
  } catch (error: any) {
    console.error('Erro ao processar voto:', error);
    return NextResponse.json(
      { error: 'Erro ao processar voto', details: error.message },
      { status: 500 }
    );
  }
}

