import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db, { queryWithRetry } from '@/lib/db';
import { groupIdToRole, stateToStatus } from '@/lib/auth-ragnarok';

export async function GET(request: NextRequest) {
  try {
    // Tentar autenticar com tratamento de erro
    let user;
    try {
      user = await authenticate(request);
    } catch (authError: any) {
      // Se não houver token ou token inválido, retornar 401 (não é erro do servidor)
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }
    
    if (!user) {
      // Sem token = não autenticado, não é erro do servidor
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    // Buscar dados completos do usuário na tabela login com retry
    let users: any[] = [];
    const maxRetries = 5;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const [rows] = await db.query(
          `SELECT account_id, userid, email, group_id, state, cashpoints, lastlogin, logincount, vip_time
           FROM login WHERE account_id = ?`,
          [user.userId]
        ) as [any[], any];
        users = Array.isArray(rows) ? rows : [];
        break; // Sucesso, sair do loop
      } catch (dbError: any) {
        console.error(`[Auth/Me] Tentativa ${attempt + 1}/${maxRetries} falhou:`, dbError.code, dbError.message);
        
        // Se não for erro de muitas conexões, tratar imediatamente
        if (dbError.code !== 'ER_CON_COUNT_ERROR') {
          if (dbError.code === 'ECONNREFUSED') {
            console.error('[Auth/Me] MySQL não está rodando');
            return NextResponse.json(
              { error: 'Servidor de banco de dados não disponível' },
              { status: 503 }
            );
          }
          if (dbError.code === 'ER_BAD_DB_ERROR') {
            console.error('[Auth/Me] Banco de dados não encontrado');
            return NextResponse.json(
              { error: 'Banco de dados não encontrado' },
              { status: 503 }
            );
          }
          if (dbError.code === 'ER_NO_SUCH_TABLE') {
            console.error('[Auth/Me] Tabela não encontrada');
            return NextResponse.json(
              { error: 'Tabela não encontrada' },
              { status: 503 }
            );
          }
          // Para outros erros, tentar novamente ou retornar erro
          if (attempt < maxRetries - 1) {
            const waitTime = 500 * (attempt + 1);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }
          throw dbError;
        }
        
        // Se for erro de muitas conexões e ainda há tentativas, aguardar e tentar novamente
        if (attempt < maxRetries - 1) {
          const waitTime = 500 * (attempt + 1); // 500ms, 1000ms, 1500ms, etc
          console.warn(`[Auth/Me] Muitas conexões, aguardando ${waitTime}ms antes de tentar novamente...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue; // Tentar novamente
        } else {
          // Última tentativa falhou
          console.error('[Auth/Me] Todas as tentativas falharam - muitas conexões');
          return NextResponse.json(
            { error: 'Servidor temporariamente indisponível' },
            { status: 503 }
          );
        }
      }
    }

    if (users.length === 0) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    const userRow = users[0];
    const role = groupIdToRole(userRow.group_id);
    const status = stateToStatus(userRow.state);
    
    // Buscar pontos de votação (vote_pontos_celio) com tratamento de erro
    let votePoints: any[] = [];
    try {
      const [rows] = await db.query(
        'SELECT pontos FROM vote_pontos_celio WHERE account_id = ?',
        [user.userId]
      ) as [any[], any];
      votePoints = Array.isArray(rows) ? rows : [];
    } catch (voteError: any) {
      // Se a tabela não existir ou houver erro, usar valor padrão
      console.warn('Erro ao buscar pontos de votação:', voteError.message);
      votePoints = [];
    }

    // Calcular dias VIP restantes
    let vipDays = 0;
    if (userRow.vip_time && userRow.vip_time > 0) {
      const currentTime = Math.floor(Date.now() / 1000); // Timestamp atual em segundos
      if (userRow.vip_time > currentTime) {
        // vip_time é um timestamp Unix, calcular diferença em dias
        const secondsRemaining = userRow.vip_time - currentTime;
        vipDays = Math.ceil(secondsRemaining / 86400); // 86400 segundos = 1 dia
      }
    }

    return NextResponse.json({
      user: {
        id: userRow.account_id,
        username: userRow.userid,
        email: userRow.email,
        role,
        status,
        coins: userRow.cashpoints || 0,
        points: votePoints[0]?.pontos || 0,
        vip_days: vipDays,
        last_login: userRow.lastlogin,
        login_count: userRow.logincount || 0,
      },
    });

  } catch (error: any) {
    console.error('Erro ao buscar dados do usuário:', error);
    console.error('Stack:', error.stack);
    return NextResponse.json(
      { 
        error: 'Erro interno do servidor',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

