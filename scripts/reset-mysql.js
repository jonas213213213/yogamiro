const mysql = require('mysql2/promise');
require('dotenv').config();

async function resetMySQL() {
  console.log('🔄 Tentando resetar conexões do MySQL...\n');
  
  // Tentar conectar sem especificar database primeiro
  let adminConnection;
  
  try {
    // Tentar várias vezes com diferentes estratégias
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        console.log(`Tentativa ${attempt + 1}/5...`);
        
        adminConnection = await mysql.createConnection({
          host: process.env.DB_HOST || 'localhost',
          user: process.env.DB_USER || 'root',
          password: process.env.DB_PASSWORD || '',
          // Não especificar database para ter mais chance de conectar
        });
        
        console.log('✅ Conectado!\n');
        break;
      } catch (error) {
        if (attempt === 4) {
          throw error;
        }
        console.log(`   Aguardando ${(attempt + 1) * 2} segundos...`);
        await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 2000));
      }
    }

    // Fechar todas as conexões sleep (ociosas) do banco específico
    console.log('🔍 Procurando conexões ociosas...');
    const dbName = process.env.DB_NAME || 'ragnarok';
    
    try {
      const [processes] = await adminConnection.execute(`
        SELECT id, user, host, db, command, time, state, info
        FROM information_schema.processlist 
        WHERE db = ? AND command = 'Sleep' AND time > 10
      `, [dbName]);

      console.log(`   Encontradas ${processes.length} conexões ociosas\n`);

      if (processes.length > 0) {
        console.log('🔧 Fechando conexões ociosas...');
        let closed = 0;
        
        for (const proc of processes) {
          try {
            await adminConnection.execute(`KILL ?`, [proc.id]);
            closed++;
          } catch (error) {
            // Ignorar erros (conexão já foi fechada)
          }
        }
        
        console.log(`✅ ${closed} conexão(ões) fechada(s)\n`);
      } else {
        console.log('✅ Nenhuma conexão ociosa encontrada\n');
      }
    } catch (error) {
      console.log(`⚠️  Não foi possível verificar processos: ${error.message}\n`);
    }

    // Verificar status final
    console.log('📊 Status final:');
    try {
      const [connections] = await adminConnection.execute(
        "SHOW STATUS WHERE Variable_name = 'Threads_connected'"
      );
      const [maxConn] = await adminConnection.execute(
        "SHOW VARIABLES WHERE Variable_name = 'max_connections'"
      );
      
      const active = parseInt(connections[0].Value);
      const max = parseInt(maxConn[0].Value);
      const usage = (active / max) * 100;
      
      console.log(`   Conexões ativas: ${active}/${max} (${usage.toFixed(1)}%)`);
      
      if (usage < 80) {
        console.log('✅ Status OK!\n');
      } else {
        console.log('⚠️  Ainda há muitas conexões. Considere reiniciar o MySQL.\n');
      }
    } catch (error) {
      console.log(`   ⚠️  Não foi possível verificar status: ${error.message}\n`);
    }

    await adminConnection.end();
    console.log('✅ Processo concluído!\n');
    console.log('💡 Agora reinicie o servidor Next.js (Ctrl+C e npm run dev)\n');
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
    console.error('\n💡 SOLUÇÕES:\n');
    console.error('1. Reinicie o MySQL:');
    console.error('   - Abra services.msc');
    console.error('   - Procure por MySQL');
    console.error('   - Clique com botão direito → Reiniciar\n');
    console.error('2. Reinicie o servidor Next.js:');
    console.error('   - No terminal, pressione Ctrl+C');
    console.error('   - Execute: npm run dev\n');
    console.error('3. Se persistir, aumente max_connections no MySQL:\n');
    console.error('   - Edite: C:\\ProgramData\\MySQL\\MySQL Server X.X\\my.ini');
    console.error('   - Adicione: max_connections = 500');
    console.error('   - Reinicie o MySQL\n');
    
    process.exit(1);
  }
}

resetMySQL();


