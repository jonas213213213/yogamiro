const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'yogamiro',
};

async function seed() {
  let connection;
  
  try {
    connection = await mysql.createConnection(config);

    console.log('🌱 Iniciando seed do banco de dados...\n');

    // Hash da senha padrão do admin
    const hashedPassword = await bcrypt.hash('admin', 10);

    // Criar usuário admin
    await connection.query(
      `INSERT IGNORE INTO users (id, username, email, password, role, status, email_verified) 
       VALUES (1, 'admin', 'admin@admin.com', ?, 'admin', 'active', TRUE)`,
      [hashedPassword]
    );
    console.log('✅ Usuário admin criado (admin@admin.com / admin)');

    // Criar pontos para o admin
    await connection.query(
      `INSERT IGNORE INTO user_points (user_id, points, coins) VALUES (1, 0, 0)`
    );

    // Configurações padrão do site
    const defaultSettings = [
      ['site_name', 'YogamiRO', 'string', 'general', 'Nome do site'],
      ['site_description', 'Servidor privado de Ragnarok Online com sistema único de rates escolhíveis', 'string', 'general', 'Descrição do site'],
      ['site_logo_light', '/images/logo-light.png', 'string', 'assets', 'Logo claro'],
      ['site_logo_dark', '/images/logo-dark.png', 'string', 'assets', 'Logo escuro'],
      ['rate_ix_exp', '1', 'number', 'rates', 'Rate IX - EXP'],
      ['rate_ix_job', '1', 'number', 'rates', 'Rate IX - Job'],
      ['rate_ix_drop', '1', 'number', 'rates', 'Rate IX - Drop'],
      ['rate_25x_exp', '25', 'number', 'rates', 'Rate 25x - EXP'],
      ['rate_25x_job', '25', 'number', 'rates', 'Rate 25x - Job'],
      ['rate_25x_drop', '25', 'number', 'rates', 'Rate 25x - Drop'],
      ['rate_50x_exp', '50', 'number', 'rates', 'Rate 50x - EXP'],
      ['rate_50x_job', '50', 'number', 'rates', 'Rate 50x - Job'],
      ['rate_50x_drop', '50', 'number', 'rates', 'Rate 50x - Drop'],
      ['rate_100x_exp', '100', 'number', 'rates', 'Rate 100x - EXP'],
      ['rate_100x_job', '100', 'number', 'rates', 'Rate 100x - Job'],
      ['rate_100x_drop', '100', 'number', 'rates', 'Rate 100x - Drop'],
      ['server_online', 'true', 'boolean', 'server', 'Servidor online'],
      ['max_level', '175', 'number', 'server', 'Nível máximo'],
      ['max_job_level', '60', 'number', 'server', 'Job level máximo'],
    ];

    for (const [key, value, type, group, desc] of defaultSettings) {
      await connection.query(
        `INSERT IGNORE INTO settings (key_name, value, type, group_name, description) 
         VALUES (?, ?, ?, ?, ?)`,
        [key, value, type, group, desc]
      );
    }
    console.log('✅ Configurações padrão criadas');

    // Sites de votação exemplo
    const voteSites = [
      ['RagnaTop', 'https://ragnatop.com', null, '/images/votes/ragnatop.png', 10, 12],
      ['TopRagnarok', 'https://topragnarok.com', null, '/images/votes/topragnarok.png', 10, 12],
    ];

    for (const [name, url, api, logo, points, cooldown] of voteSites) {
      await connection.query(
        `INSERT IGNORE INTO vote_sites (name, url, api_url, logo_url, reward_points, cooldown_hours) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, url, api, logo, points, cooldown]
      );
    }
    console.log('✅ Sites de votação criados');

    // Notícia exemplo
    await connection.query(
      `INSERT IGNORE INTO news (id, title, slug, content, excerpt, author_id, category, featured, published, published_at)
       VALUES (1, 'Bem-vindo ao YogamiRO!', 'bem-vindo-ao-yogamiro', 
       '<p>Bem-vindo ao YogamiRO! Este é um servidor privado de Ragnarok Online com sistema único de rates escolhíveis.</p><p>Escolha sua experiência: IX Temporada, 25x, 50x ou 100x!</p>', 
       'Bem-vindo ao YogamiRO! Escolha sua experiência de jogo.',
       1, 'anuncio', TRUE, TRUE, NOW())`
    );
    console.log('✅ Notícia exemplo criada');

    // Item da loja exemplo
    await connection.query(
      `INSERT IGNORE INTO shop_items (name, description, category, price_points, item_id, quantity, featured, active)
       VALUES ('Pacote Iniciante', 'Pacote especial para novos jogadores', 'pacotes', 100, NULL, 1, TRUE, TRUE)`
    );
    console.log('✅ Item da loja exemplo criado');

    console.log('\n🎉 Seed concluído com sucesso!');
    console.log('\n⚠️  LEMBRE-SE: Altere a senha do admin em produção!');
    
  } catch (error) {
    console.error('❌ Erro no seed:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seed();

