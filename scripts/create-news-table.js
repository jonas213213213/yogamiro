const mysql = require('mysql2/promise');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok',
};

async function createNewsTable() {
  let connection;
  try {
    connection = await mysql.createConnection(config);
    console.log('🔌 Conectado ao MySQL');

    // Verificar se existe
    const [tables] = await connection.query("SHOW TABLES LIKE 'news'");

    if (tables.length > 0) {
      console.log('✅ Tabela news já existe!');
      
      // Verificar estrutura
      const [columns] = await connection.query('DESCRIBE news');
      console.log('\n📊 Estrutura da tabela:');
      columns.forEach((col) => {
        console.log(`   - ${col.Field}: ${col.Type}`);
      });
    } else {
      console.log('📝 Criando tabela news...');
      
      await connection.query(`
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
      
      console.log('✅ Tabela news criada com sucesso!');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
    if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('💡 Banco de dados não encontrado.');
    }
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createNewsTable();

