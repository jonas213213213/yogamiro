import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'base_level';
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    let orderBy = 'base_level DESC';
    let query = `
      SELECT c.char_id, c.account_id, c.name, c.class, c.base_level, c.job_level, 
             c.zeny, c.guild_id, c.online, l.userid as account_name
      FROM \`char\` c
      INNER JOIN login l ON c.account_id = l.account_id
      WHERE l.state = 0
    `;

    switch (type) {
      case 'job_level':
        orderBy = 'job_level DESC, base_level DESC';
        break;
      case 'zeny':
        orderBy = 'zeny DESC';
        break;
      case 'pvp':
        orderBy = 'base_level DESC';
        break;
      default:
        orderBy = 'base_level DESC';
    }

    query += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;

    const [characters] = await db.query(query, [limit, offset]) as any[];

    // Contar total
    const [count] = await db.query(
      `SELECT COUNT(*) as total FROM \`char\` c
       INNER JOIN login l ON c.account_id = l.account_id
       WHERE l.state = 0`
    ) as any[];

    return NextResponse.json({
      ranking: characters.map((char: any, index: number) => ({
        id: char.char_id,
        user_id: char.account_id,
        name: char.name,
        class: char.class.toString(),
        base_level: char.base_level,
        job_level: char.job_level,
        zeny: char.zeny,
        guild_id: char.guild_id || undefined,
        online: char.online === 1,
        account_name: char.account_name,
        position: offset + index + 1,
      })),
      total: (count as any[])[0].total,
      type,
      limit,
      offset,
    });

  } catch (error: any) {
    console.error('Erro ao buscar ranking:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

