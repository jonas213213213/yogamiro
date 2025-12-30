/**
 * Script para verificar se o ambiente está configurado corretamente para produção
 * Execute: node scripts/verificar-deploy.js
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkmark() {
  return `${colors.green}✓${colors.reset}`;
}

function cross() {
  return `${colors.red}✗${colors.reset}`;
}

async function verificarDeploy() {
  log('\n🔍 Verificando configuração para deploy na Hostinger...\n', 'blue');

  let erros = [];
  let avisos = [];

  // 1. Verificar arquivo .env
  log('1. Verificando arquivo .env...', 'blue');
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    erros.push('Arquivo .env não encontrado! Crie um arquivo .env baseado no exemplo.');
  } else {
    log(`   ${checkmark()} Arquivo .env encontrado`);
  }

  // 2. Verificar variáveis de ambiente obrigatórias
  log('\n2. Verificando variáveis de ambiente...', 'blue');
  
  const variaveis = {
    DB_HOST: process.env.DB_HOST,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DB_NAME: process.env.DB_NAME,
    JWT_SECRET: process.env.JWT_SECRET,
    API_URL: process.env.API_URL,
  };

  for (const [key, value] of Object.entries(variaveis)) {
    if (!value || value === '') {
      erros.push(`Variável ${key} não está definida no .env`);
      log(`   ${cross()} ${key}: não definida`, 'red');
    } else {
      // Mascarar senhas e secrets
      if (key === 'DB_PASSWORD' || key === 'JWT_SECRET') {
        log(`   ${checkmark()} ${key}: ${'*'.repeat(Math.min(value.length, 20))}...`);
      } else {
        log(`   ${checkmark()} ${key}: ${value}`);
      }
    }
  }

  // 3. Verificar JWT_SECRET seguro
  if (process.env.JWT_SECRET) {
    if (process.env.JWT_SECRET.length < 32) {
      avisos.push('JWT_SECRET deve ter pelo menos 32 caracteres para segurança');
      log(`   ${cross()} JWT_SECRET muito curto (${process.env.JWT_SECRET.length} caracteres)`, 'yellow');
    } else if (process.env.JWT_SECRET === 'your-secret-key-change-in-production') {
      erros.push('JWT_SECRET ainda está com o valor padrão! Altere para uma chave segura.');
      log(`   ${cross()} JWT_SECRET ainda está com valor padrão!`, 'red');
    } else {
      log(`   ${checkmark()} JWT_SECRET tem tamanho adequado`);
    }
  }

  // 4. Verificar API_URL
  if (process.env.API_URL) {
    if (process.env.API_URL.startsWith('http://localhost')) {
      avisos.push('API_URL está usando localhost. Em produção, use HTTPS com seu domínio.');
      log(`   ${cross()} API_URL ainda aponta para localhost`, 'yellow');
    } else if (!process.env.API_URL.startsWith('https://')) {
      avisos.push('API_URL deve usar HTTPS em produção para segurança.');
      log(`   ${cross()} API_URL não está usando HTTPS`, 'yellow');
    } else {
      log(`   ${checkmark()} API_URL configurada corretamente`);
    }
  }

  // 5. Testar conexão com banco de dados
  log('\n3. Testando conexão com banco de dados...', 'blue');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ragnarok',
    });

    await connection.query('SELECT 1');
    await connection.end();
    log(`   ${checkmark()} Conexão com banco de dados OK`);
  } catch (error) {
    erros.push(`Erro ao conectar no banco de dados: ${error.message}`);
    log(`   ${cross()} Erro na conexão: ${error.message}`, 'red');
  }

  // 6. Verificar se node_modules existe
  log('\n4. Verificando dependências...', 'blue');
  const nodeModulesPath = path.join(process.cwd(), 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) {
    avisos.push('node_modules não encontrado. Execute: npm install');
    log(`   ${cross()} node_modules não encontrado`, 'yellow');
  } else {
    log(`   ${checkmark()} node_modules encontrado`);
  }

  // 7. Verificar se .next existe (build feito)
  log('\n5. Verificando build...', 'blue');
  const nextPath = path.join(process.cwd(), '.next');
  if (!fs.existsSync(nextPath)) {
    avisos.push('Build não encontrado. Execute: npm run build');
    log(`   ${cross()} Build não encontrado (.next/)`, 'yellow');
  } else {
    log(`   ${checkmark()} Build encontrado`);
  }

  // 8. Verificar arquivos importantes
  log('\n6. Verificando arquivos do projeto...', 'blue');
  const arquivosImportantes = [
    'package.json',
    'next.config.js',
    'app/layout.tsx',
    'lib/db.ts',
  ];

  for (const arquivo of arquivosImportantes) {
    const arquivoPath = path.join(process.cwd(), arquivo);
    if (fs.existsSync(arquivoPath)) {
      log(`   ${checkmark()} ${arquivo}`);
    } else {
      erros.push(`Arquivo importante não encontrado: ${arquivo}`);
      log(`   ${cross()} ${arquivo} não encontrado`, 'red');
    }
  }

  // Resumo
  log('\n' + '='.repeat(50), 'blue');
  log('\n📊 RESUMO DA VERIFICAÇÃO\n', 'blue');

  if (erros.length === 0 && avisos.length === 0) {
    log('✅ Tudo configurado corretamente! Pronto para deploy!', 'green');
  } else {
    if (erros.length > 0) {
      log(`\n❌ ERROS ENCONTRADOS (${erros.length}):`, 'red');
      erros.forEach((erro, index) => {
        log(`   ${index + 1}. ${erro}`, 'red');
      });
    }

    if (avisos.length > 0) {
      log(`\n⚠️  AVISOS (${avisos.length}):`, 'yellow');
      avisos.forEach((aviso, index) => {
        log(`   ${index + 1}. ${aviso}`, 'yellow');
      });
    }

    log('\n⚠️  Corrija os erros antes de fazer o deploy!', 'yellow');
  }

  log('\n' + '='.repeat(50) + '\n', 'blue');

  process.exit(erros.length > 0 ? 1 : 0);
}

verificarDeploy().catch((error) => {
  log(`\n❌ Erro fatal: ${error.message}`, 'red');
  process.exit(1);
});

