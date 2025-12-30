import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');
    const featured = searchParams.get('featured');
    const category = searchParams.get('category');

    let query = `
      SELECT n.*, l.userid as author_name 
      FROM news n
      LEFT JOIN login l ON n.author_id = l.account_id
      WHERE n.published = TRUE
    `;
    const params: any[] = [];

    if (featured === 'true') {
      query += ' AND n.featured = TRUE';
    }

    if (category) {
      query += ' AND n.category = ?';
      params.push(category);
    }

    query += ' ORDER BY n.published_at DESC, n.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const result = await db.query(query, params) as any;
    const news = Array.isArray(result) ? result[0] : result;

    // Contar total
    let countQuery = 'SELECT COUNT(*) as total FROM news WHERE published = TRUE';
    const countParams: any[] = [];
    
    if (featured === 'true') {
      countQuery += ' AND featured = TRUE';
    }
    if (category) {
      countQuery += ' AND category = ?';
      countParams.push(category);
    }

    const countResult = await db.query(countQuery, countParams) as any;
    const count = Array.isArray(countResult) ? countResult[0] : countResult;
    const total = Array.isArray(count) && count[0] ? count[0].total : 0;

    return NextResponse.json({
      news: Array.isArray(news) ? news : [],
      total,
      limit,
      offset,
    });

  } catch (error: any) {
    // Se MySQL não estiver disponível, retornar array vazio
    console.error('Erro ao buscar notícias (MySQL não disponível):', error.message);
    return NextResponse.json({
      news: [],
      total: 0,
      limit: parseInt(request.nextUrl.searchParams.get('limit') || '10'),
      offset: parseInt(request.nextUrl.searchParams.get('offset') || '0'),
    });
  }
}

