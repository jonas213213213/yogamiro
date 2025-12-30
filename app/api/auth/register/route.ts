import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { md5Hash, generateToken, groupIdToRole } from '@/lib/auth-ragnarok';

export async function POST(request: NextRequest) {
  try {
    const { username, email, password, sex, birthdate, referral_code } = await request.json();

    // Validações
    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Username, email e senha são obrigatórios' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'A senha deve ter pelo menos 6 caracteres' },
        { status: 400 }
      );
    }

    if (username.length < 3 || username.length > 23) {
      return NextResponse.json(
        { error: 'Username deve ter entre 3 e 23 caracteres' },
        { status: 400 }
      );
    }

    // Validação de sexo
    const validSex = ['M', 'F', 'S'];
    const userSex = sex && validSex.includes(sex.toUpperCase()) ? sex.toUpperCase() : 'M';

    // Verificar se usuário já existe na tabela login
    let existingUsers: any[];
    try {
      const [result] = await db.query(
        'SELECT account_id FROM login WHERE userid = ? OR email = ?',
        [username, email]
      ) as any[];
      existingUsers = result; // result já é o array de linhas
    } catch (dbError: any) {
      if (dbError.code === 'ECONNREFUSED') {
        return NextResponse.json(
          { error: 'Servidor de banco de dados não disponível. Configure o MySQL primeiro.' },
          { status: 503 }
        );
      }
      if (dbError.code === 'ER_BAD_DB_ERROR') {
        return NextResponse.json(
          { error: 'Banco de dados não encontrado. Verifique o nome do banco no arquivo .env (deve ser "ragnarok")' },
          { status: 503 }
        );
      }
      throw dbError;
    }

    if (existingUsers.length > 0) {
      return NextResponse.json(
        { error: 'Username ou email já está em uso' },
        { status: 409 }
      );
    }

    // Hash da senha em MD5 (padrão do Ragnarok)
    const hashedPassword = md5Hash(password);

    // Preparar data de nascimento
    let birthdateValue = null;
    if (birthdate) {
      try {
        const date = new Date(birthdate);
        if (!isNaN(date.getTime())) {
          birthdateValue = date.toISOString().split('T')[0]; // Formato YYYY-MM-DD
        }
      } catch (e) {
        // Ignorar se data inválida
      }
    }

    // Criar usuário na tabela login do Ragnarok
    const result = await db.query(
      `INSERT INTO login (userid, user_pass, email, sex, birthdate, group_id, state, cashpoints, character_slots) 
       VALUES (?, ?, ?, ?, ?, 0, 0, 0, 15)`,
      [username, hashedPassword, email, userSex, birthdateValue]
    ) as any;

    // mysql2 retorna [result, fields] para INSERT
    const insertResult = Array.isArray(result) ? result[0] : result;
    const accountId = insertResult.insertId;

    // Criar registro de pontos de votação (vote_pontos_celio)
    try {
      await db.query(
        `INSERT INTO vote_pontos_celio (account_id, pontos) 
         VALUES (?, 0)`,
        [accountId]
      );
    } catch (voteError: any) {
      // Se a tabela não existir ou houver erro, apenas logar
      console.warn('Erro ao criar registro de pontos de votação:', voteError.message);
    }

    // Criar registro de nova conta (acc_reg_num)
    await db.query(
      `INSERT INTO acc_reg_num (account_id, \`key\`, \`index\`, value) 
       VALUES (?, '#new_account', 0, 1)`,
      [accountId]
    );

    // Processar código de referência se fornecido (opcional - pode ser implementado depois)
    // TODO: Implementar sistema de referências com acc_reg_num se necessário

    // Gerar token
    const token = generateToken({
      userId: accountId,
      username,
      role: 'user',
    });

    // Resposta
    const response = NextResponse.json({
      message: 'Conta criada com sucesso',
      user: {
        id: accountId,
        username,
        email,
        role: 'user',
      },
      token,
    }, { status: 201 });

    // Definir cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;

  } catch (error: any) {
    console.error('Erro no registro:', error);
    
    // Mensagens de erro mais específicas
    if (error.code === 'ER_BAD_DB_ERROR') {
      return NextResponse.json(
        { error: 'Banco de dados não encontrado. Verifique o arquivo .env' },
        { status: 503 }
      );
    }
    
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'Username ou email já está em uso' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

