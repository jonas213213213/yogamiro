require('dotenv').config();
const mysql = require('mysql2/promise');

async function checkTables() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ragnarok',
    });

    console.log('Verificando estrutura das tabelas de votação...\n');

    // Verificar vote_log_celio
    try {
      const [logCols] = await connection.query('DESCRIBE vote_log_celio');
      console.log('=== vote_log_celio ===');
      console.log(JSON.stringify(logCols, null, 2));
    } catch (e) {
      console.log('❌ Tabela vote_log_celio não existe ou erro:', e.message);
    }

    // Verificar vote_pontos_celio
    try {
      const [pontosCols] = await connection.query('DESCRIBE vote_pontos_celio');
      console.log('\n=== vote_pontos_celio ===');
      console.log(JSON.stringify(pontosCols, null, 2));
    } catch (e) {
      console.log('❌ Tabela vote_pontos_celio não existe ou erro:', e.message);
    }

    // Verificar algumas linhas de exemplo
    try {
      const [logRows] = await connection.query('SELECT * FROM vote_log_celio LIMIT 1');
      console.log('\n=== Exemplo vote_log_celio ===');
      console.log(JSON.stringify(logRows, null, 2));
    } catch (e) {
      console.log('Sem dados em vote_log_celio');
    }

    try {
      const [pontosRows] = await connection.query('SELECT * FROM vote_pontos_celio LIMIT 1');
      console.log('\n=== Exemplo vote_pontos_celio ===');
      console.log(JSON.stringify(pontosRows, null, 2));
    } catch (e) {
      console.log('Sem dados em vote_pontos_celio');
    }

  } catch (error) {
    console.error('Erro:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkTables();


