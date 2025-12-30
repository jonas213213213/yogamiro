const mysql = require('mysql2/promise');
require('dotenv').config();

async function addButtonTextColumn() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ragnarok',
    });

    console.log('Verificando e atualizando tabela vote_sites...\n');

    // Verificar se a tabela existe
    const tablesResult = await connection.query(
      "SHOW TABLES LIKE 'vote_sites'"
    );
    const tables = Array.isArray(tablesResult) ? tablesResult[0] : tablesResult;

    if (!Array.isArray(tables) || tables.length === 0) {
      console.log('ℹ️  Tabela vote_sites não existe. Execute npm run db:migrate primeiro.');
      return;
    }

    // Verificar se a coluna já existe
    const columnsResult = await connection.query(
      "SHOW COLUMNS FROM vote_sites LIKE 'button_text'"
    );
    const columns = Array.isArray(columnsResult) ? columnsResult[0] : columnsResult;

    if (!Array.isArray(columns) || columns.length === 0) {
      try {
        await connection.query(
          'ALTER TABLE vote_sites ADD COLUMN button_text VARCHAR(50) DEFAULT "VOTAR"'
        );
        console.log('✅ Coluna button_text adicionada com sucesso!');
      } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log('ℹ️  Coluna button_text já existe');
        } else {
          throw error;
        }
      }
    } else {
      console.log('ℹ️  Coluna button_text já existe');
    }

    console.log('\n🎉 Processo concluído!');
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

addButtonTextColumn();

