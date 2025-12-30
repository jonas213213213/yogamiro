import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    // Contar jogadores online (personagens online)
    // Nota: 'char' é palavra reservada, usar backticks
    const [onlineChars] = await db.query(
      'SELECT COUNT(*) as total FROM `char` WHERE online = 1'
    ) as any[];

    const onlineCount = (onlineChars as any[])[0].total || 0;

    // Total de contas ativas
    const [totalAccounts] = await db.query(
      'SELECT COUNT(*) as total FROM login WHERE state = 0'
    ) as any[];

    const accountsCount = (totalAccounts as any[])[0].total || 0;

    // Total de personagens
    const [totalChars] = await db.query(
      'SELECT COUNT(*) as total FROM `char`'
    ) as any[];

    const charsCount = (totalChars as any[])[0].total || 0;

    // Assumir servidor online se houver jogadores ou contas
    const isOnline = onlineCount > 0 || accountsCount > 0;

    return NextResponse.json({
      online: isOnline,
      players_online: onlineCount,
      total_accounts: accountsCount,
      total_characters: charsCount,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    // Se MySQL não estiver disponível, retornar valores padrão
    console.error('Erro ao buscar status do servidor (MySQL não disponível):', error.message);
    return NextResponse.json({
      online: false,
      players_online: 0,
      total_accounts: 0,
      total_characters: 0,
      timestamp: new Date().toISOString(),
      note: 'MySQL não disponível - valores padrão',
    });
  }
}

