const mysql = require('mysql2/promise');
const crypto = require('crypto');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok',
};

// Função MD5 (usado pelo Ragnarok)
function md5(text) {
  return crypto.createHash('md5').update(text).digest('hex');
}

async function createAdmin() {
  let connection;
  
  try {
    connection = await mysql.createConnection(config);
    console.log('🔌 Conectado ao MySQL');

    const email = 'admin@admin.com';
    const username = 'admin';
    const password = 'admin';

    // Verificar se já existe
    const [existing] = await connection.query(
      'SELECT account_id, userid, email, group_id FROM login WHERE email = ? OR userid = ?',
      [email, username]
    );

    if (existing.length > 0) {
      const user = existing[0];
      console.log(`\n⚠️  Usuário já existe:`);
      console.log(`   - ID: ${user.account_id}`);
      console.log(`   - Username: ${user.userid}`);
      console.log(`   - Email: ${user.email}`);
      console.log(`   - Group ID: ${user.group_id} (${user.group_id === 99 ? 'Admin' : 'Não é admin'})`);

      if (user.group_id !== 99) {
        console.log('\n🔄 Atualizando para admin...');
        await connection.query(
          'UPDATE login SET group_id = 99, user_pass = ? WHERE account_id = ?',
          [md5(password), user.account_id]
        );
        console.log('✅ Usuário atualizado para admin!');
      } else {
        // Atualizar senha se necessário
        await connection.query(
          'UPDATE login SET user_pass = ? WHERE account_id = ?',
          [md5(password), user.account_id]
        );
        console.log('✅ Senha atualizada!');
      }
    } else {
      console.log('\n👤 Criando conta admin...');
      const [result] = await connection.query(
        `INSERT INTO login (userid, user_pass, email, sex, group_id, state, cashpoints, character_slots)
         VALUES (?, ?, ?, 'M', 99, 0, 0, 15)`,
        [username, md5(password), email]
      );

      const accountId = result.insertId;
      console.log(`✅ Conta admin criada! ID: ${accountId}`);

      // Criar registros iniciais
      await connection.query(
        `INSERT INTO acc_reg_num (account_id, \`key\`, \`index\`, value) 
         VALUES (?, '#vote_pontos', 0, 0)`,
        [accountId]
      );
      console.log('✅ Registros iniciais criados');
    }

    console.log('\n🎉 Configuração completa!');
    console.log('\n📋 Credenciais:');
    console.log(`   Email: ${email}`);
    console.log(`   Username: ${username}`);
    console.log(`   Senha: ${password}`);
    console.log('\n📝 Próximos passos:');
    console.log('   1. Acesse: http://localhost:3001/login');
    console.log('   2. Faça login com as credenciais acima');
    console.log('   3. Depois acesse: http://localhost:3001/admin');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    
    if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('\n💡 O banco de dados não existe. Importe o backup primeiro:');
      console.log('   npm run db:import');
      console.log('   ou');
      console.log('   mysql -u root -p ragnarok < backup_ragnarok_2025-12-22_10-02-20.sql');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 MySQL não está rodando. Inicie o MySQL primeiro.');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createAdmin();



