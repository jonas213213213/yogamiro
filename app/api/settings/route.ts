import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdmin } from '@/lib/middleware';
import { setCache, invalidateCache, isCacheValid, getCachedData } from '@/lib/settings-cache';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const group = searchParams.get('group');

    // SEMPRE verificar cache primeiro - se tiver cache válido, retornar imediatamente sem consultar banco
    if (isCacheValid()) {
      let cachedData = getCachedData();
      
      // Se há grupo específico, filtrar do cache
      if (group) {
        const result: Record<string, string> = {};
        cachedData.forEach((setting: any) => {
          if (setting.group_name === group) {
            result[setting.key_name] = setting.value;
          }
        });
        return NextResponse.json({ settings: result });
      }
      
      // Organizar por grupo
      const grouped: Record<string, any[]> = {};
      cachedData.forEach((setting: any) => {
        if (!grouped[setting.group_name]) {
          grouped[setting.group_name] = [];
        }
        grouped[setting.group_name].push(setting);
      });

      return NextResponse.json({
        settings: grouped,
        flat: cachedData,
      });
    }
    
    // Se não tem cache válido, tentar buscar do banco (mas se falhar, retornar cache antigo se existir)

    let query = 'SELECT * FROM settings';
    const params: any[] = [];

    if (group) {
      query += ' WHERE group_name = ?';
      params.push(group);
    }

    query += ' ORDER BY group_name, key_name';

    // Tentar query com retry automático em caso de muitas conexões
    let settings: any[] = [];
    try {
      const [result] = await db.query(query, params) as [any[], any];
      settings = Array.isArray(result) ? result : [];
    } catch (queryError: any) {
      console.error('Erro na query de settings:', queryError);
      
      // Se for erro de muitas conexões, tentar novamente após um delay (silencioso)
      if (queryError.code === 'ER_CON_COUNT_ERROR') {
        // Tentar até 5 vezes com backoff exponencial
        let retrySuccess = false;
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            const waitTime = 500 * (attempt + 1); // 500ms, 1000ms, 1500ms, 2000ms, 2500ms
            await new Promise(resolve => setTimeout(resolve, waitTime));
            const [retryResult] = await db.query(query, params) as [any[], any];
            settings = Array.isArray(retryResult) ? retryResult : [];
            retrySuccess = true;
            break; // Sucesso, sair do loop
          } catch (retryError: any) {
            if (attempt === 4) {
              // Última tentativa falhou, usar cache se disponível
              const cachedData = getCachedData();
              if (cachedData && Array.isArray(cachedData)) {
                // Usar cache em vez de lançar erro
                settings = cachedData;
                retrySuccess = true;
                break;
              }
              // Se não tem cache, deixar settings vazio e deixar o catch externo tratar
              settings = [];
              break;
            }
          }
        }
        if (!retrySuccess) {
          // Se todas as tentativas falharam, usar cache se disponível
          const cachedData = getCachedData();
          if (cachedData && Array.isArray(cachedData)) {
            settings = cachedData;
          } else {
            settings = [];
          }
        }
      } else {
        // Para outros erros, tentar usar cache
        const cachedData = getCachedData();
        if (cachedData && Array.isArray(cachedData)) {
          settings = cachedData;
        } else {
          settings = [];
        }
      }
    }
    
    // Atualizar cache
    setCache(settings);

    // Se há grupo específico, retornar como objeto chave-valor
    if (group) {
      const result: Record<string, string> = {};
      settings.forEach((setting: any) => {
        result[setting.key_name] = setting.value;
      });
      return NextResponse.json({ settings: result });
    }

    // Organizar por grupo
    const grouped: Record<string, any[]> = {};
    settings.forEach((setting: any) => {
      if (!grouped[setting.group_name]) {
        grouped[setting.group_name] = [];
      }
      grouped[setting.group_name].push(setting);
    });

    return NextResponse.json({
      settings: grouped,
      flat: settings,
    });

  } catch (error: any) {
    console.error('Erro ao buscar configurações:', error);
    
    // Se houver erro de "Too many connections" e tiver cache (mesmo que antigo), retornar cache
    if (error.code === 'ER_CON_COUNT_ERROR' || error.code === 'ECONNREFUSED' || error.code === 'ER_BAD_DB_ERROR') {
      const cachedData = getCachedData();
      if (cachedData && Array.isArray(cachedData) && cachedData.length > 0) {
        if (group) {
          const result: Record<string, string> = {};
          cachedData.forEach((setting: any) => {
            if (setting.group_name === group) {
              result[setting.key_name] = setting.value;
            }
          });
          return NextResponse.json({ settings: result });
        }
        
        const grouped: Record<string, any[]> = {};
        cachedData.forEach((setting: any) => {
          if (!grouped[setting.group_name]) {
            grouped[setting.group_name] = [];
          }
          grouped[setting.group_name].push(setting);
        });

        return NextResponse.json({
          settings: grouped,
          flat: cachedData,
        });
      }
    }
    
    // Se não tem cache e deu erro, retornar valores padrão vazios em vez de erro
    // Isso evita que o frontend quebre com "Unexpected end of JSON input"
    if (group) {
      return NextResponse.json({ settings: {} });
    }
    
    return NextResponse.json({
      settings: {},
      flat: [],
    });
  }
}

export async function PUT(request: NextRequest) {
  return requireAdmin(async (req) => {
    try {
      const { key, value, type } = await req.json();

      if (!key || value === undefined) {
        return NextResponse.json(
          { error: 'Key e value são obrigatórios' },
          { status: 400 }
        );
      }

      await db.query(
        'UPDATE settings SET value = ?, type = ? WHERE key_name = ?',
        [String(value), type || 'string', key]
      );

      // Invalidar cache após atualização
      invalidateCache();

      return NextResponse.json({ message: 'Configuração atualizada com sucesso' });

    } catch (error: any) {
      console.error('Erro ao atualizar configuração:', error);
      return NextResponse.json(
        { error: 'Erro interno do servidor' },
        { status: 500 }
      );
    }
  })(request);
}

