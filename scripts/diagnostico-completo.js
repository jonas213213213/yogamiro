const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function diagnosticoCompleto() {
  console.log('🔍 DIAGNÓSTICO COMPLETO DO PROJETO\n');
  console.log('='.repeat(60));
  
  let connection = null;
  let problemas = [];
  let sucessos = [];

  // 1. Verificar arquivo .env
  console.log('\n1️⃣ Verificando arquivo .env...');
  const envPath = path.join(process.cwd(), '.env');
  
  if (!fs.existsSync(envPath)) {
    problemas.push('❌ Arquivo .env não encontrado!');
    console.log('   ❌ Arquivo .env não encontrado!');
  } else {
    sucessos.push('✅ Arquivo .env existe');
    console.log('   ✅ Arquivo .env existe');
    
    const envContent = fs.readFileSync(envPath, 'utf8');
    const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME'];
    const missingVars = requiredVars.filter(v => !envContent.includes(v));
    
    if (missingVars.length > 0) {
      problemas.push(`❌ Variáveis faltando no .env: ${missingVars.join(', ')}`);
      console.log(`   ❌ Variáveis faltando: ${missingVars.join(', ')}`);
    } else {
      sucessos.push('✅ Variáveis obrigatórias presentes no .env');
      console.log('   ✅ Variáveis obrigatórias presentes');
    }
    
    // Verificar DB_NAME
    if (envContent.includes('DB_NAME=ragnarok')) {
      sucessos.push('✅ DB_NAME está correto (ragnarok)');
      console.log('   ✅ DB_NAME está correto (ragnarok)');
    } else {
      problemas.push('❌ DB_NAME deve ser "ragnarok" (não ragnatrue ou outro)');
      console.log('   ❌ DB_NAME deve ser "ragnarok"');
    }
  }

  // 2. Verificar conexão com MySQL
  console.log('\n2️⃣ Verificando conexão com MySQL...');
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      // Não especificar database ainda
    });
    
    sucessos.push('✅ Conexão com MySQL estabelecida');
    console.log('   ✅ Conexão com MySQL estabelecida');
  } catch (error) {
    problemas.push(`❌ Não foi possível conectar ao MySQL: ${error.message}`);
    console.log(`   ❌ Erro: ${error.message}`);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('   💡 Solução: Inicie o serviço MySQL no Windows');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('   💡 Solução: Verifique DB_USER e DB_PASSWORD no .env');
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 RESUMO DO DIAGNÓSTICO\n');
    console.log(`✅ Sucessos: ${sucessos.length}`);
    console.log(`❌ Problemas: ${problemas.length}\n`);
    
    if (problemas.length > 0) {
      console.log('🔴 PROBLEMAS ENCONTRADOS:');
      problemas.forEach(p => console.log(`   ${p}`));
    }
    
    process.exit(1);
  }

  // 3. Verificar se o banco existe
  console.log('\n3️⃣ Verificando banco de dados...');
  try {
    const dbName = process.env.DB_NAME || 'ragnarok';
    const [databases] = await connection.execute(
      `SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [dbName]
    );
    
    if (databases.length === 0) {
      problemas.push(`❌ Banco de dados "${dbName}" não existe!`);
      console.log(`   ❌ Banco "${dbName}" não existe!`);
      console.log('   💡 Solução: Importe o backup do banco de dados');
    } else {
      sucessos.push(`✅ Banco de dados "${dbName}" existe`);
      console.log(`   ✅ Banco "${dbName}" existe`);
      
      // Conectar ao banco específico
      await connection.end();
      connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: dbName,
      });
    }
  } catch (error) {
    problemas.push(`❌ Erro ao verificar banco: ${error.message}`);
    console.log(`   ❌ Erro: ${error.message}`);
  }

  // 4. Verificar tabelas essenciais
  console.log('\n4️⃣ Verificando tabelas essenciais...');
  const tabelasEssenciais = ['login', 'settings', 'char'];
  
  for (const tabela of tabelasEssenciais) {
    try {
      const [tables] = await connection.execute(
        `SHOW TABLES LIKE '${tabela}'`
      );
      
      if (tables.length === 0) {
        problemas.push(`❌ Tabela "${tabela}" não encontrada`);
        console.log(`   ❌ Tabela "${tabela}" não encontrada`);
      } else {
        sucessos.push(`✅ Tabela "${tabela}" existe`);
        console.log(`   ✅ Tabela "${tabela}" existe`);
        
        // Contar registros
        try {
          const [count] = await connection.execute(`SELECT COUNT(*) as total FROM ${tabela}`);
          console.log(`      📊 Registros: ${count[0].total}`);
        } catch (e) {
          // Ignorar erros de contagem
        }
      }
    } catch (error) {
      problemas.push(`❌ Erro ao verificar tabela "${tabela}": ${error.message}`);
      console.log(`   ❌ Erro: ${error.message}`);
    }
  }

  // 5. Verificar conexões ativas
  console.log('\n5️⃣ Verificando conexões do MySQL...');
  try {
    const [connections] = await connection.execute(
      "SHOW STATUS WHERE Variable_name = 'Threads_connected'"
    );
    const [maxConn] = await connection.execute(
      "SHOW VARIABLES WHERE Variable_name = 'max_connections'"
    );
    
    const active = parseInt(connections[0].Value);
    const max = parseInt(maxConn[0].Value);
    const usage = (active / max) * 100;
    
    console.log(`   📊 Conexões ativas: ${active}`);
    console.log(`   📊 Máximo permitido: ${max}`);
    console.log(`   📊 Uso: ${usage.toFixed(1)}%`);
    
    if (usage > 80) {
      problemas.push(`⚠️  Muitas conexões ativas (${usage.toFixed(1)}%)`);
      console.log(`   ⚠️  AVISO: Muitas conexões! Considere reiniciar o Next.js`);
    } else {
      sucessos.push('✅ Número de conexões está OK');
      console.log('   ✅ Número de conexões está OK');
    }
  } catch (error) {
    console.log(`   ⚠️  Não foi possível verificar conexões: ${error.message}`);
  }

  // 6. Verificar usuários no banco
  console.log('\n6️⃣ Verificando usuários...');
  try {
    const [users] = await connection.execute('SELECT COUNT(*) as total FROM login WHERE state = 0');
    const totalUsers = users[0].total;
    
    if (totalUsers === 0) {
      problemas.push('⚠️  Nenhum usuário ativo encontrado');
      console.log('   ⚠️  Nenhum usuário ativo encontrado');
      console.log('   💡 Solução: Execute "npm run db:create-admin" para criar um admin');
    } else {
      sucessos.push(`✅ ${totalUsers} usuário(s) ativo(s) encontrado(s)`);
      console.log(`   ✅ ${totalUsers} usuário(s) ativo(s)`);
    }
  } catch (error) {
    problemas.push(`❌ Erro ao verificar usuários: ${error.message}`);
    console.log(`   ❌ Erro: ${error.message}`);
  }

  // 7. Verificar configurações
  console.log('\n7️⃣ Verificando configurações...');
  try {
    const [settings] = await connection.execute('SELECT COUNT(*) as total FROM settings');
    const totalSettings = settings[0].total;
    
    if (totalSettings === 0) {
      problemas.push('⚠️  Nenhuma configuração encontrada');
      console.log('   ⚠️  Nenhuma configuração encontrada');
      console.log('   💡 Isso é normal se você ainda não configurou nada no painel admin');
    } else {
      sucessos.push(`✅ ${totalSettings} configuração(ões) encontrada(s)`);
      console.log(`   ✅ ${totalSettings} configuração(ões)`);
    }
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') {
      problemas.push('❌ Tabela "settings" não existe');
      console.log('   ❌ Tabela "settings" não existe');
      console.log('   💡 Solução: Execute "npm run db:check" para criar');
    } else {
      problemas.push(`❌ Erro ao verificar configurações: ${error.message}`);
      console.log(`   ❌ Erro: ${error.message}`);
    }
  }

  // Fechar conexão
  if (connection) {
    await connection.end();
  }

  // Resumo final
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 RESUMO DO DIAGNÓSTICO\n');
  console.log(`✅ Sucessos: ${sucessos.length}`);
  console.log(`❌ Problemas: ${problemas.length}\n`);

  if (sucessos.length > 0) {
    console.log('✅ VERIFICAÇÕES BEM-SUCEDIDAS:');
    sucessos.forEach(s => console.log(`   ${s}`));
    console.log('');
  }

  if (problemas.length > 0) {
    console.log('🔴 PROBLEMAS ENCONTRADOS:');
    problemas.forEach(p => console.log(`   ${p}`));
    console.log('\n💡 PRÓXIMOS PASSOS:');
    
    if (problemas.some(p => p.includes('conexão') || p.includes('MySQL'))) {
      console.log('   1. Reinicie o servidor Next.js (Ctrl+C e npm run dev)');
      console.log('   2. Se não resolver, reinicie o MySQL (services.msc)');
    }
    
    if (problemas.some(p => p.includes('banco') || p.includes('tabela'))) {
      console.log('   1. Importe o backup do banco de dados');
      console.log('   2. Execute: npm run db:import');
    }
    
    if (problemas.some(p => p.includes('.env'))) {
      console.log('   1. Crie ou corrija o arquivo .env');
      console.log('   2. Verifique CONFIGURAR_ENV.md para instruções');
    }
    
    process.exit(1);
  } else {
    console.log('🎉 TUDO OK! O projeto está configurado corretamente.\n');
    process.exit(0);
  }
}

diagnosticoCompleto().catch(error => {
  console.error('\n❌ Erro fatal no diagnóstico:', error);
  process.exit(1);
});

