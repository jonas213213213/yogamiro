import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const result = await db.query(
      'SELECT * FROM shop_items ORDER BY created_at DESC'
    ) as any;

    const items = Array.isArray(result) ? result[0] : result;
    
    return NextResponse.json({ items: Array.isArray(items) ? items : [] });

  } catch (error: any) {
    console.error('Erro ao buscar itens:', error);
    return NextResponse.json({ error: 'Erro ao buscar itens' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const { name, description, price, category, image, active, featured } = await request.json();

    const result = await db.query(
      `INSERT INTO shop_items (name, description, price, category, image, active, featured, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [name, description, price, category || 'geral', image || '', active !== false, featured || false]
    ) as any;

    const insertResult = Array.isArray(result) ? result[0] : result;

    return NextResponse.json({ 
      message: 'Item adicionado com sucesso',
      id: insertResult.insertId 
    }, { status: 201 });

  } catch (error: any) {
    console.error('Erro ao adicionar item:', error);
    console.error('Stack:', error.stack);
    
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return NextResponse.json({ 
        error: 'Tabela shop_items não encontrada. Execute: node scripts/create-all-tables.js' 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: 'Erro ao adicionar item',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const { id, name, description, price, category, image, active, featured } = await request.json();

    if (!id || !name || !description || price === undefined) {
      return NextResponse.json({ error: 'ID, nome, descrição e preço são obrigatórios' }, { status: 400 });
    }

    await db.query(
      `UPDATE shop_items 
       SET name = ?, description = ?, price = ?, category = ?, image = ?, active = ?, featured = ?, updated_at = NOW()
       WHERE id = ?`,
      [name, description, price, category || 'geral', image || '', active !== false, featured || false, id]
    );

    return NextResponse.json({ message: 'Item atualizado com sucesso' });

  } catch (error: any) {
    console.error('Erro ao atualizar item:', error);
    return NextResponse.json({ 
      error: 'Erro ao atualizar item',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID é obrigatório' }, { status: 400 });
    }

    await db.query('DELETE FROM shop_items WHERE id = ?', [id]);

    return NextResponse.json({ message: 'Item excluído com sucesso' });

  } catch (error: any) {
    console.error('Erro ao excluir item:', error);
    return NextResponse.json({ 
      error: 'Erro ao excluir item',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}

