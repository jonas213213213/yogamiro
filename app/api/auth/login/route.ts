import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { compareMD5Password, generateToken, groupIdToRole, stateToStatus } from '@/lib/auth-ragnarok';

export async function POST(request: NextRequest) {
  try {
    const { username, email, password } = await request.json();

    // Aceitar username ou email
    const identifier = username || email;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Usuário e senha são obrigatórios' },
        { status: 400 }
      );
    }

    // Buscar usuário na tabela login do Ragnarok com retry automático agressivo
    let users: any[] = [];
    const maxRetries = 10; // Aumentado para 10 tentativas
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // mysql2/promise com pool retorna [rows, fields]
        // Buscar por username (userid) ou email
        const [rows] = await db.query(
          'SELECT account_id, userid, user_pass, email, group_id, state, cashpoints, lastlogin FROM login WHERE userid = ? OR email = ?',
          [identifier, identifier]
        ) as [any[], any];
        users = Array.isArray(rows) ? rows : [];
        break; // Sucesso, sair do loop
      } catch (dbError: any) {
        console.error(`[Login] Tentativa ${attempt + 1}/${maxRetries} falhou:`, dbError.code, dbError.message);
        
        // Se não for erro de muitas conexões, tratar imediatamente
        if (dbError.code !== 'ER_CON_COUNT_ERROR') {
          if (dbError.code === 'ECONNREFUSED') {
            console.error('[Login] MySQL não está rodando');
            return NextResponse.json(
              { error: 'Servidor de banco de dados não disponível. Configure o MySQL primeiro.' },
              { status: 503 }
            );
          }
          if (dbError.code === 'ER_BAD_DB_ERROR') {
            console.error('[Login] Banco de dados não encontrado');
            return NextResponse.json(
              { error: 'Banco de dados não encontrado. Verifique o nome do banco no arquivo .env (deve ser "ragnarok")' },
              { status: 503 }
            );
          }
          if (dbError.code === 'ER_NO_SUCH_TABLE') {
            console.error('[Login] Tabela não encontrada');
            return NextResponse.json(
              { error: 'Tabela não encontrada. Importe o backup do banco de dados primeiro.' },
              { status: 503 }
            );
          }
          console.error('[Login] Erro desconhecido:', dbError.code, dbError.message);
          return NextResponse.json(
            { error: `Erro de conexão com banco de dados: ${dbError.message}` },
            { status: 503 }
          );
        }
        
        // Se for erro de muitas conexões e ainda há tentativas, aguardar e tentar novamente
        if (attempt < maxRetries - 1) {
          const waitTime = 500 * (attempt + 1); // 500ms, 1000ms, 1500ms, etc (aumentado)
          console.warn(`[Login] Muitas conexões, aguardando ${waitTime}ms antes de tentar novamente...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue; // Tentar novamente
        } else {
          // Última tentativa falhou
          console.error('[Login] Todas as tentativas falharam - muitas conexões');
          return NextResponse.json(
            { 
              error: 'Servidor temporariamente indisponível. Aguarde alguns segundos e tente novamente.',
              hint: 'Execute "npm run db:check" para verificar o estado do banco de dados'
            },
            { status: 503 }
          );
        }
      }
    }

    if (users.length === 0) {
      return NextResponse.json(
        { error: 'Usuário ou senha incorretos' },
        { status: 401 }
      );
    }

    const userRow = users[0];

    // Verificar status (state = 0 = ativo)
    if (userRow.state !== 0) {
      return NextResponse.json(
        { error: 'Conta inativa ou banida' },
        { status: 403 }
      );
    }

    // Verificar senha MD5
    const isValid = compareMD5Password(password, userRow.user_pass);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Usuário ou senha incorretos' },
        { status: 401 }
      );
    }

    // Atualizar último login
    await db.query(
      'UPDATE login SET lastlogin = NOW() WHERE account_id = ?',
      [userRow.account_id]
    );

    // Converter dados do Ragnarok para nosso formato
    const role = groupIdToRole(userRow.group_id);
    const status = stateToStatus(userRow.state);

    // Gerar token
    const token = generateToken({
      userId: userRow.account_id,
      username: userRow.userid,
      role,
    });

    // Criar resposta
    const response = NextResponse.json({
      message: 'Login realizado com sucesso',
      user: {
        id: userRow.account_id,
        username: userRow.userid,
        email: userRow.email,
        role,
        status,
        coins: userRow.cashpoints || 0,
      },
      token,
    });

    // Definir cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 dias
    });

    return response;

  } catch (error: any) {
    console.error('Erro no login:', error);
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

