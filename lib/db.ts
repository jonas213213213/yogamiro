import mysql from 'mysql2/promise';

// Configuração para usar o banco de dados do servidor Ragnarok
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ragnarok', // Nome do banco do backup
  waitForConnections: true,
  connectionLimit: 20, // Reduzido ainda mais para evitar "Too many connections"
  queueLimit: 0, // Sem limite de fila
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000, // 10 segundos
  // Configurações adicionais
  multipleStatements: false,
  dateStrings: false,
});

// Função helper para query com retry automático
export async function queryWithRetry(
  query: string,
  params?: any[],
  maxRetries: number = 3,
  delay: number = 1000
): Promise<any> {
  let lastError: any;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await pool.query(query, params);
    } catch (error: any) {
      lastError = error;
      
      // Se for erro de muitas conexões, aguardar antes de tentar novamente
      if (error.code === 'ER_CON_COUNT_ERROR' && attempt < maxRetries - 1) {
        const waitTime = delay * (attempt + 1); // Backoff exponencial
        console.warn(`[DB] Muitas conexões, aguardando ${waitTime}ms antes de tentar novamente (tentativa ${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      // Para outros erros, lançar imediatamente
      throw error;
    }
  }
  
  // Se todas as tentativas falharam, lançar o último erro
  throw lastError;
}

export default pool;

