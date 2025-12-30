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
      'SELECT * FROM news ORDER BY created_at DESC'
    ) as any;

    // mysql2 retorna [rows, fields]
    const news = Array.isArray(result) ? result[0] : result;
    
    return NextResponse.json({ news: Array.isArray(news) ? news : [] });

  } catch (error: any) {
    console.error('Erro ao buscar notícias:', error);
    return NextResponse.json({ error: 'Erro ao buscar notícias' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let user: any;
  let formData: any;
  
  try {
    user = await authenticate(request);
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    formData = await request.json();
    const { title, content, category, featured, published, image_url } = formData;

    if (!title || !content) {
      return NextResponse.json({ error: 'Título e conteúdo são obrigatórios' }, { status: 400 });
    }

    // Verificar e adicionar coluna image_url se não existir
    try {
      // Verificar se a coluna existe primeiro
      const [columns] = await db.query("SHOW COLUMNS FROM news LIKE 'image_url'") as any;
      if (!columns || columns.length === 0) {
        await db.query('ALTER TABLE news ADD COLUMN image_url VARCHAR(500) NULL');
        console.log('Coluna image_url adicionada à tabela news');
      }
    } catch (alterError: any) {
      // Ignorar erro se a coluna já existir
      if (!alterError.message.includes('Duplicate column name') && 
          !alterError.message.includes('already exists') &&
          !alterError.message.includes('Duplicate column')) {
        console.error('Erro ao verificar/adicionar coluna image_url:', alterError);
      }
    }

    // Gerar slug a partir do título
    const slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + '-' + Date.now();

    const now = published ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
    
    // Tentar inserir com image_url primeiro
    try {
      const result = await db.query(
        `INSERT INTO news (title, slug, content, category, featured, published, author_id, published_at, image_url, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          title, 
          slug, 
          content, 
          category || 'geral', 
          featured ? 1 : 0, 
          published ? 1 : 0, 
          user.userId,
          now,
          image_url || null
        ]
      ) as any;

      const insertResult = Array.isArray(result) ? result[0] : result;

      return NextResponse.json({ 
        message: 'Notícia criada com sucesso',
        id: insertResult.insertId 
      }, { status: 201 });
    } catch (insertError: any) {
      // Se falhar por causa de image_url, tentar sem essa coluna
      if (insertError.code === 'ER_BAD_FIELD_ERROR' && insertError.message.includes('image_url')) {
        const result = await db.query(
          `INSERT INTO news (title, slug, content, category, featured, published, author_id, published_at, created_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            title, 
            slug, 
            content, 
            category || 'geral', 
            featured ? 1 : 0, 
            published ? 1 : 0, 
            user.userId,
            now
          ]
        ) as any;

        const insertResult = Array.isArray(result) ? result[0] : result;

        return NextResponse.json({ 
          message: 'Notícia criada com sucesso (sem imagem)',
          id: insertResult.insertId 
        }, { status: 201 });
      }
      throw insertError;
    }

  } catch (error: any) {
    console.error('Erro ao criar notícia:', error);
    console.error('Stack:', error.stack);
    
    // Se o erro for por coluna image_url não existir, tentar adicionar e tentar novamente
    if (error.code === 'ER_BAD_FIELD_ERROR' && error.message.includes('image_url') && formData && user) {
      try {
        await db.query('ALTER TABLE news ADD COLUMN image_url VARCHAR(500) NULL');
        // Tentar novamente após adicionar a coluna
        const { title, content, category, featured, published, image_url } = formData;
        const slug = title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') + '-' + Date.now();
        const now = published ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
        
        const retryResult = await db.query(
          `INSERT INTO news (title, slug, content, category, featured, published, author_id, published_at, image_url, created_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            title, 
            slug, 
            content, 
            category || 'geral', 
            featured ? 1 : 0, 
            published ? 1 : 0, 
            user.userId,
            now,
            image_url || null
          ]
        ) as any;
        
        const retryInsertResult = Array.isArray(retryResult) ? retryResult[0] : retryResult;
        return NextResponse.json({ 
          message: 'Notícia criada com sucesso',
          id: retryInsertResult.insertId 
        }, { status: 201 });
      } catch (retryError: any) {
        console.error('Erro ao tentar novamente após adicionar coluna:', retryError);
      }
    }
    
    if (error.code === 'ER_NO_SUCH_TABLE') {
      // Tentar criar a tabela automaticamente
      try {
        await db.query(`
          CREATE TABLE IF NOT EXISTS news (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            slug VARCHAR(255) UNIQUE NULL,
            content TEXT NOT NULL,
            excerpt TEXT NULL,
            author_id INT NOT NULL,
            category VARCHAR(50) DEFAULT 'geral',
            featured BOOLEAN DEFAULT FALSE,
            published BOOLEAN DEFAULT TRUE,
            published_at TIMESTAMP NULL,
            image_url VARCHAR(500) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_author (author_id),
            INDEX idx_category (category),
            INDEX idx_published (published),
            INDEX idx_featured (featured),
            INDEX idx_created (created_at),
            INDEX idx_slug (slug)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        
        // Adicionar coluna image_url se não existir (para tabelas já criadas)
        try {
          await db.query('ALTER TABLE news ADD COLUMN image_url VARCHAR(500) NULL');
        } catch (alterError: any) {
          // Ignorar erro se a coluna já existir
          if (!alterError.message.includes('Duplicate column name')) {
            console.error('Erro ao adicionar coluna image_url:', alterError);
          }
        }
        
        // Tentar novamente após criar a tabela
        if (formData && user) {
          const { title, content, category, featured, published, image_url } = formData;
          const slug = title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') + '-' + Date.now();
          const now = published ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
          
          const retryResult = await db.query(
            `INSERT INTO news (title, slug, content, category, featured, published, author_id, published_at, image_url, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
              title, 
              slug, 
              content, 
              category || 'geral', 
              featured ? 1 : 0, 
              published ? 1 : 0, 
              user.userId,
              now,
              image_url || null
            ]
          ) as any;
          
          const retryInsertResult = Array.isArray(retryResult) ? retryResult[0] : retryResult;
          return NextResponse.json({ 
            message: 'Notícia criada com sucesso (tabela criada automaticamente)',
            id: retryInsertResult.insertId 
          }, { status: 201 });
        }
      } catch (createError: any) {
        console.error('Erro ao criar tabela news:', createError);
      }
    }
    
    return NextResponse.json({ 
      error: 'Erro ao criar notícia',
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

    const { id, title, content, category, featured, published, image_url } = await request.json();

    if (!id || !title || !content) {
      return NextResponse.json({ error: 'ID, título e conteúdo são obrigatórios' }, { status: 400 });
    }

    // Verificar e adicionar coluna image_url se não existir
    try {
      await db.query('ALTER TABLE news ADD COLUMN image_url VARCHAR(500) NULL');
    } catch (alterError: any) {
      // Ignorar erro se a coluna já existir
      if (!alterError.message.includes('Duplicate column name') && !alterError.message.includes('already exists')) {
        console.error('Erro ao adicionar coluna image_url:', alterError);
      }
    }

    const now = published ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
    
    // Tentar atualizar com image_url primeiro
    try {
      await db.query(
        `UPDATE news 
         SET title = ?, content = ?, category = ?, featured = ?, published = ?, published_at = ?, image_url = ?, updated_at = NOW()
         WHERE id = ?`,
        [title, content, category || 'geral', featured ? 1 : 0, published ? 1 : 0, now, image_url || null, id]
      );
    } catch (updateError: any) {
      // Se falhar por causa de image_url, tentar sem essa coluna
      if (updateError.message.includes('image_url')) {
        await db.query(
          `UPDATE news 
           SET title = ?, content = ?, category = ?, featured = ?, published = ?, published_at = ?, updated_at = NOW()
           WHERE id = ?`,
          [title, content, category || 'geral', featured ? 1 : 0, published ? 1 : 0, now, id]
        );
      } else {
        throw updateError;
      }
    }

    return NextResponse.json({ message: 'Notícia atualizada com sucesso' });

  } catch (error: any) {
    console.error('Erro ao atualizar notícia:', error);
    return NextResponse.json({ 
      error: 'Erro ao atualizar notícia',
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

    await db.query('DELETE FROM news WHERE id = ?', [id]);

    return NextResponse.json({ message: 'Notícia excluída com sucesso' });

  } catch (error: any) {
    console.error('Erro ao excluir notícia:', error);
    return NextResponse.json({ 
      error: 'Erro ao excluir notícia',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}

