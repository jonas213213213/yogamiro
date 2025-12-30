import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const [items] = await db.query(
      'SELECT *, image as image_url FROM shop_items WHERE active = TRUE ORDER BY featured DESC, created_at DESC'
    ) as any[];

    // Garantir que todos os itens tenham image_url (usando image se image_url não existir)
    const itemsWithImage = items.map((item: any) => ({
      ...item,
      image_url: item.image_url || item.image || null,
    }));

    return NextResponse.json({ items: itemsWithImage });

  } catch (error: any) {
    // Se MySQL não estiver disponível, retornar array vazio
    console.error('Erro ao buscar itens da loja (MySQL não disponível):', error.message);
    return NextResponse.json({ items: [] });
  }
}

