const mysql = require('mysql2/promise');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok',
};

async function checkTable() {
  let connection;
  try {
    connection = await mysql.createConnection(config);
    console.log('🔌 Conectado ao MySQL');

    // Verificar se tabela existe
    const [tables] = await connection.query(
      "SHOW TABLES LIKE 'settings'"
    );

    if (tables.length === 0) {
      console.log('❌ Tabela settings NÃO existe!');
      console.log('💡 Execute: npm run db:migrate');
      
      // Criar tabela settings
      console.log('\n📝 Criando tabela settings...');
      await connection.query(`
        CREATE TABLE IF NOT EXISTS settings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          key_name VARCHAR(100) UNIQUE NOT NULL,
          value TEXT NULL,
          type VARCHAR(50) DEFAULT 'string',
          group_name VARCHAR(50) DEFAULT 'general',
          description TEXT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_key (key_name),
          INDEX idx_group (group_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      console.log('✅ Tabela settings criada!');
    } else {
      console.log('✅ Tabela settings existe!');
      
      // Contar registros
      const [count] = await connection.query('SELECT COUNT(*) as total FROM settings');
      console.log(`📊 Total de configurações: ${count[0].total}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
    if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('💡 Banco de dados não encontrado. Importe o backup primeiro.');
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkTable();



