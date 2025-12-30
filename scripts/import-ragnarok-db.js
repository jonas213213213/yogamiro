const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok',
};

async function importDatabase() {
  let connection;
  
  try {
    // Conectar sem especificar database primeiro
    connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
    });

    console.log('🔌 Conectado ao MySQL');

    // Criar database se não existir
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${config.database}`);
    await connection.query(`USE ${config.database}`);
    console.log(`✅ Database "${config.database}" criado/selecionado`);

    // Procurar arquivo SQL
    const sqlFile = path.join(__dirname, '..', 'backup_ragnarok_2025-12-22_10-02-20.sql');
    
    if (!fs.existsSync(sqlFile)) {
      console.error(`❌ Arquivo SQL não encontrado: ${sqlFile}`);
      console.log('\n📝 Por favor, importe manualmente usando:');
      console.log(`   mysql -u ${config.user} -p ${config.database} < backup_ragnarok_2025-12-22_10-02-20.sql`);
      return;
    }

    console.log(`📂 Encontrado arquivo: ${sqlFile}`);
    console.log('⏳ Importando banco de dados... (isso pode levar alguns minutos)');
    
    // Ler arquivo SQL
    const sqlContent = fs.readFileSync(sqlFile, 'utf8');
    
    // Dividir em comandos individuais (separados por ;)
    // Remover comentários e linhas vazias
    const commands = sqlContent
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--') && !cmd.startsWith('/*'));

    console.log(`📊 Executando ${commands.length} comandos...`);

    let executed = 0;
    for (const command of commands) {
      try {
        await connection.query(command);
        executed++;
        if (executed % 100 === 0) {
          console.log(`   ✅ ${executed}/${commands.length} comandos executados...`);
        }
      } catch (error) {
        // Ignorar alguns erros comuns
        if (!error.message.includes('already exists') && !error.message.includes('Duplicate entry')) {
          console.error(`   ⚠️  Erro ao executar comando: ${error.message.substring(0, 100)}`);
        }
      }
    }

    console.log(`\n✅ Importação concluída! ${executed} comandos executados.`);

    // Verificar dados importados
    const [loginCount] = await connection.query('SELECT COUNT(*) as total FROM login');
    const [charCount] = await connection.query('SELECT COUNT(*) as total FROM char');
    
    console.log(`\n📊 Dados importados:`);
    console.log(`   - Contas: ${loginCount[0].total}`);
    console.log(`   - Personagens: ${charCount[0].total}`);

    // Verificar/criar conta admin
    const [adminAccounts] = await connection.query(
      "SELECT account_id, userid, email FROM login WHERE email = 'admin@admin.com'"
    );

    if (adminAccounts.length === 0) {
      console.log('\n👤 Criando conta admin...');
      await connection.query(
        `INSERT INTO login (userid, user_pass, email, group_id, state, cashpoints)
         VALUES ('admin', MD5('admin'), 'admin@admin.com', 99, 0, 0)`
      );
      console.log('✅ Conta admin criada: admin@admin.com / admin');
    } else {
      console.log(`\n👤 Conta admin já existe: ${adminAccounts[0].email}`);
    }

    console.log('\n🎉 Configuração completa!');
    console.log('\n📝 Próximos passos:');
    console.log('   1. Configure o arquivo .env com suas credenciais MySQL');
    console.log('   2. Reinicie o servidor Next.js');
    console.log('   3. Acesse http://localhost:3001/login');
    console.log('   4. Faça login com admin@admin.com / admin');
    
  } catch (error) {
    console.error('❌ Erro na importação:', error.message);
    console.log('\n💡 Dica: Tente importar manualmente:');
    console.log(`   mysql -u ${config.user} -p ${config.database} < backup_ragnarok_2025-12-22_10-02-20.sql`);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

importDatabase();



