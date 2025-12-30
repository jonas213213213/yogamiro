import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    // Players online
    const [onlineChars] = await db.query(
      'SELECT COUNT(*) as total FROM `char` WHERE online = 1'
    ) as any[];
    const playersOnline = (onlineChars as any[])[0]?.total || 0;

    // Total de contas (logins)
    const [totalLogins] = await db.query(
      'SELECT COUNT(*) as total FROM login WHERE state = 0'
    ) as any[];
    const totalLogin = (totalLogins as any[])[0]?.total || 0;

    // Total de personagens
    const [totalChars] = await db.query(
      'SELECT COUNT(*) as total FROM `char`'
    ) as any[];
    const totalCharsCount = (totalChars as any[])[0]?.total || 0;

    // Total de MVP mortos
    // Tentar diferentes tabelas possíveis para MVP kills
    let totalMvpKills = 0;
    const possibleTables = [
      // Tabela padrão do rAthena/eAthena
      { query: 'SELECT COUNT(*) as total FROM mob_killlog WHERE mob_id IN (SELECT id FROM mob_db WHERE MEXP > 0)' },
      // Tabela alternativa
      { query: 'SELECT COUNT(*) as total FROM kill_log WHERE type = "MVP"' },
      // Tabela de log de mortes
      { query: 'SELECT COUNT(*) as total FROM log WHERE type = "MVP_KILL"' },
      // Tabela de estatísticas
      { query: 'SELECT SUM(mvp_kills) as total FROM char' },
    ];

    for (const table of possibleTables) {
      try {
        const [mvpKills] = await db.query(table.query) as any[];
        const count = (mvpKills as any[])[0]?.total || 0;
        if (count > 0) {
          totalMvpKills = count;
          break;
        }
      } catch (error) {
        // Continuar tentando outras tabelas
        continue;
      }
    }

    // Total de zeny (soma de todos os zeny dos personagens)
    const [totalZenyResult] = await db.query(
      'SELECT COALESCE(SUM(zeny), 0) as total FROM `char`'
    ) as any[];
    const totalZeny = Number((totalZenyResult as any[])[0]?.total) || 0;

    // Total de cash (soma de todos os cashpoints das contas)
    const [totalCashResult] = await db.query(
      'SELECT COALESCE(SUM(cashpoints), 0) as total FROM login WHERE state = 0'
    ) as any[];
    const totalCash = Number((totalCashResult as any[])[0]?.total) || 0;

    // Total de visitas únicas ao site
    let totalVisits = 0;
    try {
      const [visitsResult] = await db.query(
        'SELECT COUNT(DISTINCT ip_address) as total FROM site_visits WHERE is_unique = 1'
      ) as any[];
      totalVisits = Number((visitsResult as any[])[0]?.total) || 0;
    } catch (error) {
      console.error('Erro ao buscar visitas:', error);
    }

    // Total de downloads
    let totalDownloads = 0;
    try {
      const [downloadsResult] = await db.query(
        'SELECT COUNT(*) as total FROM downloads'
      ) as any[];
      totalDownloads = Number((downloadsResult as any[])[0]?.total) || 0;
    } catch (error) {
      console.error('Erro ao buscar downloads:', error);
    }

    // Total de vendas no mês atual
    let monthlySales = 0;
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const [salesResult] = await db.query(
        `SELECT COALESCE(SUM(amount), 0) as total 
         FROM transactions 
         WHERE type IN ('donation', 'purchase') 
         AND status = 'completed'
         AND MONTH(created_at) = ? 
         AND YEAR(created_at) = ?`,
        [currentMonth, currentYear]
      ) as any[];
      monthlySales = Number((salesResult as any[])[0]?.total) || 0;
    } catch (error) {
      console.error('Erro ao buscar vendas do mês:', error);
    }

    return NextResponse.json({
      players_online: playersOnline,
      total_login: totalLogin,
      total_chars: totalCharsCount,
      total_mvp_kills: totalMvpKills,
      total_zeny: totalZeny,
      total_cash: totalCash,
      total_visits: totalVisits,
      total_downloads: totalDownloads,
      monthly_sales: monthlySales,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('Erro ao buscar estatísticas do servidor:', error);
    return NextResponse.json(
      {
        players_online: 0,
        total_login: 0,
        total_chars: 0,
        total_mvp_kills: 0,
        total_zeny: 0,
        total_cash: 0,
        total_visits: 0,
        total_downloads: 0,
        monthly_sales: 0,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

