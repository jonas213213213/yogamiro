const mysql = require('mysql2/promise');
require('dotenv').config();

async function forcarReset() {
  console.log('🔄 Tentando forçar reset de conexões...\n');
  
  // Estratégia: tentar conectar várias vezes com delays maiores
  let connection = null;
  const maxTentativas = 20;
  
  for (let i = 0; i < maxTentativas; i++) {
    try {
      console.log(`Tentativa ${i + 1}/${maxTentativas}...`);
      
      connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        // Não especificar database para ter mais chance
        connectTimeout: 5000, // 5 segundos
      });
      
      console.log('✅ Conectado!\n');
      break;
    } catch (error) {
      if (i === maxTentativas - 1) {
        console.error('\n❌ Não foi possível conectar após', maxTentativas, 'tentativas');
        console.error('\n💡 SOLUÇÃO NECESSÁRIA:');
        console.error('   Você PRECISA reiniciar o MySQL manualmente:');
        console.error('   1. Pressione Win + R');
        console.error('   2. Digite: services.msc');
        console.error('   3. Procure por MySQL');
        console.error('   4. Clique com botão direito → Reiniciar\n');
        process.exit(1);
      }
      
      const waitTime = Math.min((i + 1) * 3, 30); // Máximo 30 segundos
      console.log(`   Aguardando ${waitTime} segundos...`);
      await new Promise(resolve => setTimeout(resolve, waitTime * 1000));
    }
  }

  try {
    const dbName = process.env.DB_NAME || 'ragnarok';
    
    // Fechar TODAS as conexões sleep do banco
    console.log('🔧 Fechando conexões ociosas...');
    const [processes] = await connection.execute(`
      SELECT id FROM information_schema.processlist 
      WHERE db = ? AND command = 'Sleep'
    `, [dbName]);

    console.log(`   Encontradas ${processes.length} conexões ociosas`);

    let closed = 0;
    for (const proc of processes) {
      try {
        await connection.execute(`KILL ?`, [proc.id]);
        closed++;
      } catch (e) {
        // Ignorar
      }
    }

    console.log(`✅ ${closed} conexão(ões) fechada(s)\n`);

    // Verificar status
    const [conn] = await connection.execute(
      "SHOW STATUS WHERE Variable_name = 'Threads_connected'"
    );
    const [max] = await connection.execute(
      "SHOW VARIABLES WHERE Variable_name = 'max_connections'"
    );
    
    const active = parseInt(conn[0].Value);
    const maxConn = parseInt(max[0].Value);
    
    console.log(`📊 Status: ${active}/${maxConn} conexões (${((active/maxConn)*100).toFixed(1)}%)\n`);

    await connection.end();
    
    if (active < maxConn * 0.8) {
      console.log('✅ Pronto! Agora reinicie o Next.js (Ctrl+C e npm run dev)\n');
    } else {
      console.log('⚠️  Ainda há muitas conexões. Reinicie o MySQL manualmente.\n');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    await connection?.end();
    process.exit(1);
  }
}

forcarReset();


