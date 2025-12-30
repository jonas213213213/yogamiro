const mysql = require('mysql2/promise');
const crypto = require('crypto');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok',
};

function md5Hash(text) {
  return crypto.createHash('md5').update(text).digest('hex');
}

async function testLogin() {
  let connection;
  
  try {
    connection = await mysql.createConnection(config);
    console.log('🔌 Conectado ao MySQL\n');

    const email = 'admin@admin.com';
    const password = 'admin';

    // Testar query exatamente como no código
    console.log('📋 Testando query de login...');
    const [result] = await connection.query(
      'SELECT account_id, userid, user_pass, email, group_id, state, cashpoints, lastlogin FROM login WHERE email = ?',
      [email]
    );

    console.log('✅ Query executada com sucesso');
    console.log('📊 Tipo do resultado:', typeof result);
    console.log('📊 É array?', Array.isArray(result));
    console.log('📊 Tamanho:', result?.length || 0);
    
    if (result && result.length > 0) {
      const user = result[0];
      console.log('\n👤 Usuário encontrado:');
      console.log('   - ID:', user.account_id);
      console.log('   - Username:', user.userid);
      console.log('   - Email:', user.email);
      console.log('   - Group ID:', user.group_id);
      console.log('   - State:', user.state);
      console.log('   - Password Hash:', user.user_pass);

      // Testar comparação de senha
      const inputHash = md5Hash(password);
      console.log('\n🔐 Testando senha:');
      console.log('   - Hash da senha "admin":', inputHash);
      console.log('   - Hash no banco:', user.user_pass);
      console.log('   - Senha válida?', inputHash === user.user_pass);

      if (inputHash === user.user_pass) {
        console.log('\n✅ Login seria bem-sucedido!');
      } else {
        console.log('\n❌ Senha não confere!');
      }
    } else {
      console.log('\n❌ Usuário não encontrado!');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error('Código:', error.code);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testLogin();



