const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixConnections() {
  let adminConnection;
  
  try {
    console.log('🔧 Tentando corrigir conexões do MySQL...\n');
    
    // Conectar como root/admin para poder fechar conexões
    adminConnection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      // Não especificar database para conectar como admin
    });

    console.log('✅ Conectado como administrador\n');

    // Verificar conexões ativas
    console.log('🔍 Verificando conexões ativas...');
    const [processes] = await adminConnection.execute('SHOW PROCESSLIST');
    console.log(`   Total de processos: ${processes.length}\n`);

    // Fechar conexões antigas (mais de 1 hora)
    console.log('🔧 Fechando conexões antigas (mais de 1 hora)...');
    const [closed] = await adminConnection.execute(`
      SELECT COUNT(*) as total 
      FROM information_schema.processlist 
      WHERE db = ? 
      AND command = 'Sleep' 
      AND time > 3600
    `, [process.env.DB_NAME || 'ragnarok']);
    
    console.log(`   Conexões antigas encontradas: ${closed[0].total}`);

    // Fechar todas as conexões sleep (ociosas) do banco específico
    const [sleepConnections] = await adminConnection.execute(`
      SELECT id 
      FROM information_schema.processlist 
      WHERE db = ? 
      AND command = 'Sleep' 
      AND time > 60
    `, [process.env.DB_NAME || 'ragnarok']);

    let closedCount = 0;
    for (const conn of sleepConnections) {
      try {
        await adminConnection.execute(`KILL ${conn.id}`);
        closedCount++;
      } catch (error) {
        // Ignorar erros ao fechar conexões que já foram fechadas
      }
    }

    console.log(`   Conexões fechadas: ${closedCount}\n`);

    // Verificar novamente
    const [processesAfter] = await adminConnection.execute('SHOW PROCESSLIST');
    console.log(`✅ Conexões ativas agora: ${processesAfter.length}\n`);

    // Verificar configurações do MySQL
    console.log('🔍 Verificando configurações do MySQL...');
    const [maxConn] = await adminConnection.execute(
      "SHOW VARIABLES WHERE Variable_name = 'max_connections'"
    );
    const [threadsConn] = await adminConnection.execute(
      "SHOW STATUS WHERE Variable_name = 'Threads_connected'"
    );
    
    console.log(`   Máximo de conexões: ${maxConn[0].Value}`);
    console.log(`   Conexões ativas: ${threadsConn[0].Value}`);
    
    const usage = (parseInt(threadsConn[0].Value) / parseInt(maxConn[0].Value)) * 100;
    console.log(`   Uso: ${usage.toFixed(1)}%\n`);

    if (usage > 80) {
      console.log('⚠️  AVISO: Ainda há muitas conexões ativas!');
      console.log('   Considere reiniciar o servidor Next.js para liberar conexões do pool.\n');
    } else {
      console.log('✅ Número de conexões está OK agora!\n');
    }

    console.log('✅ Correção concluída!\n');

  } catch (error) {
    console.error('❌ Erro ao corrigir conexões:', error.message);
    
    if (error.code === 'ER_CON_COUNT_ERROR') {
      console.error('\n💡 O MySQL está com muitas conexões abertas.');
      console.error('   Tente uma das seguintes soluções:');
      console.error('   1. Reinicie o servidor MySQL');
      console.error('   2. Reinicie o servidor Next.js (Ctrl+C e npm run dev)');
      console.error('   3. Aumente max_connections no MySQL\n');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 MySQL não está rodando. Inicie o serviço MySQL.\n');
    } else {
      console.error('\n💡 Erro:', error.code, error.message, '\n');
    }
    
    process.exit(1);
  } finally {
    if (adminConnection) {
      await adminConnection.end();
    }
  }
}

fixConnections();


