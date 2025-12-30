import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const [rows] = await db.query(
      'SELECT * FROM vote_sites ORDER BY order_index ASC, id ASC'
    ) as any[];

    return NextResponse.json({ vote_sites: rows || [] });
  } catch (error: any) {
    console.error('Erro ao buscar sites de votação:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar sites de votação', vote_sites: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, url, image_url, button_text, reward_points, cooldown_hours, order_index, active } = body;

    console.log('Dados recebidos para criar site de votação:', body);

    if (!name || !url) {
      return NextResponse.json(
        { error: 'Nome e URL são obrigatórios' },
        { status: 400 }
      );
    }

    // Validar URL
    try {
      new URL(url);
    } catch {
      return NextResponse.json(
        { error: 'URL inválida' },
        { status: 400 }
      );
    }

    // Valores padrão
    const finalButtonText = button_text || 'VOTAR';
    const finalRewardPoints = reward_points ? Number(reward_points) : 10;
    const finalCooldownHours = cooldown_hours ? Number(cooldown_hours) : 12;
    const finalOrderIndex = order_index !== undefined ? Number(order_index) : 0;
    const finalActive = active !== undefined ? Boolean(active) : true;

    const [result] = await db.query(
      `INSERT INTO vote_sites (name, url, logo_url, reward_points, cooldown_hours, order_index, active, button_text) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        url,
        image_url || null,
        finalRewardPoints,
        finalCooldownHours,
        finalOrderIndex,
        finalActive,
        finalButtonText,
      ]
    ) as any;

    return NextResponse.json({
      message: 'Site de votação criado com sucesso',
      vote_site: {
        id: result.insertId,
        name,
        url,
        logo_url: image_url,
        button_text: button_text || 'VOTAR',
        reward_points: reward_points || 10,
        cooldown_hours: cooldown_hours || 12,
        order_index: order_index || 0,
        active: active !== undefined ? active : true,
      },
    });
  } catch (error: any) {
    console.error('Erro ao criar site de votação:', error);
    console.error('Stack trace:', error.stack);
    return NextResponse.json(
      { 
        error: 'Erro ao criar site de votação', 
        details: error.message,
        sqlMessage: error.sqlMessage || null,
        code: error.code || null,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    const { id, name, url, image_url, button_text, reward_points, cooldown_hours, order_index, active } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'ID é obrigatório' },
        { status: 400 }
      );
    }

    await db.query(
      `UPDATE vote_sites 
       SET name = ?, url = ?, logo_url = ?, button_text = ?, reward_points = ?, cooldown_hours = ?, order_index = ?, active = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        name,
        url,
        image_url || null,
        button_text || 'VOTAR',
        reward_points || 10,
        cooldown_hours || 12,
        order_index || 0,
        active !== undefined ? active : true,
        id,
      ]
    );

    return NextResponse.json({ message: 'Site de votação atualizado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao atualizar site de votação:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar site de votação', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID é obrigatório' },
        { status: 400 }
      );
    }

    await db.query('DELETE FROM vote_sites WHERE id = ?', [id]);

    return NextResponse.json({ message: 'Site de votação removido com sucesso' });
  } catch (error: any) {
    console.error('Erro ao remover site de votação:', error);
    return NextResponse.json(
      { error: 'Erro ao remover site de votação', details: error.message },
      { status: 500 }
    );
  }
}

