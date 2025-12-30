const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDatabase() {
  let connection;
  
  try {
    console.log('🔍 Verificando conexão com o banco de dados...\n');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ragnarok',
    });

    console.log('✅ Conexão com o banco de dados estabelecida!\n');

    // Verificar se a tabela login existe
    console.log('🔍 Verificando tabela "login"...');
    const [loginTables] = await connection.execute(
      "SHOW TABLES LIKE 'login'"
    );
    
    if (loginTables.length === 0) {
      console.log('❌ Tabela "login" não encontrada!');
      console.log('   Você precisa importar o backup do banco de dados.\n');
    } else {
      console.log('✅ Tabela "login" existe');
      
      // Contar usuários
      const [users] = await connection.execute('SELECT COUNT(*) as total FROM login');
      console.log(`   Total de usuários: ${users[0].total}\n`);
    }

    // Verificar se a tabela settings existe
    console.log('🔍 Verificando tabela "settings"...');
    const [settingsTables] = await connection.execute(
      "SHOW TABLES LIKE 'settings'"
    );
    
    if (settingsTables.length === 0) {
      console.log('❌ Tabela "settings" não encontrada!');
      console.log('   Criando tabela "settings"...\n');
      
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS settings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          group_name VARCHAR(50) NOT NULL,
          key_name VARCHAR(100) NOT NULL,
          value TEXT,
          type VARCHAR(20) DEFAULT 'string',
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY unique_setting (group_name, key_name),
          INDEX idx_group (group_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      
      console.log('✅ Tabela "settings" criada!\n');
    } else {
      console.log('✅ Tabela "settings" existe');
      
      // Contar configurações
      const [settings] = await connection.execute('SELECT COUNT(*) as total FROM settings');
      console.log(`   Total de configurações: ${settings[0].total}\n`);
    }

    // Verificar conexões ativas
    console.log('🔍 Verificando conexões ativas...');
    const [connections] = await connection.execute(
      "SHOW STATUS WHERE Variable_name = 'Threads_connected'"
    );
    const [maxConnections] = await connection.execute(
      "SHOW VARIABLES WHERE Variable_name = 'max_connections'"
    );
    
    console.log(`   Conexões ativas: ${connections[0].Value}`);
    console.log(`   Máximo de conexões: ${maxConnections[0].Value}`);
    
    if (parseInt(connections[0].Value) > parseInt(maxConnections[0].Value) * 0.8) {
      console.log('⚠️  AVISO: Muitas conexões ativas! Considere aumentar max_connections.\n');
    } else {
      console.log('✅ Número de conexões está OK\n');
    }

    // Verificar processos
    console.log('🔍 Verificando processos do MySQL...');
    const [processes] = await connection.execute('SHOW PROCESSLIST');
    console.log(`   Total de processos: ${processes.length}`);
    
    if (processes.length > 50) {
      console.log('⚠️  AVISO: Muitos processos ativos! Isso pode causar lentidão.\n');
    } else {
      console.log('✅ Número de processos está OK\n');
    }

    console.log('✅ Verificação concluída com sucesso!\n');

  } catch (error) {
    console.error('❌ Erro ao verificar banco de dados:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Solução: Inicie o serviço MySQL no Windows');
      console.error('   - Abra "Serviços" (services.msc)');
      console.error('   - Procure por "MySQL" e inicie o serviço\n');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('\n💡 Solução: O banco de dados não existe');
      console.error('   - Verifique o nome do banco no arquivo .env');
      console.error('   - Deve ser: DB_NAME=ragnarok\n');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\n💡 Solução: Credenciais incorretas');
      console.error('   - Verifique DB_USER e DB_PASSWORD no arquivo .env\n');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkDatabase();


