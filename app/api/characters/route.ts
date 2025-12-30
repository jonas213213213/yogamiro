import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  return requireAuth(async (req) => {
    try {
      const userId = req.user!.userId;

      const [characters] = await db.query(
        'SELECT char_id, account_id, name, class, base_level, job_level, zeny, guild_id, online, last_login FROM `char` WHERE account_id = ? ORDER BY char_id DESC',
        [userId]
      ) as any[];

      return NextResponse.json({
        characters: characters.map((char: any) => ({
          id: char.char_id,
          user_id: char.account_id,
          name: char.name,
          class: char.class.toString(),
          base_level: char.base_level,
          job_level: char.job_level,
          zeny: char.zeny,
          guild_id: char.guild_id || undefined,
          online: char.online === 1,
          rate_type: '50x', // Default, pode ser ajustado depois
        })),
      });

    } catch (error: any) {
      console.error('Erro ao buscar personagens:', error);
      return NextResponse.json(
        { error: 'Erro interno do servidor' },
        { status: 500 }
      );
    }
  })(request);
}

export async function POST(request: NextRequest) {
  return requireAuth(async (req) => {
    try {
      const userId = req.user!.userId;
      const { name, class: charClass, rate_type } = await req.json();

      if (!name || !charClass || !rate_type) {
        return NextResponse.json(
          { error: 'Nome, classe e rate são obrigatórios' },
          { status: 400 }
        );
      }

      // Validar rate
      const validRates = ['ix', '25x', '50x', '100x'];
      if (!validRates.includes(rate_type)) {
        return NextResponse.json(
          { error: 'Rate inválido' },
          { status: 400 }
        );
      }

      // Verificar se nome já existe
      const [existing] = await db.query(
        'SELECT char_id FROM `char` WHERE name = ?',
        [name]
      ) as any[];

      if (existing.length > 0) {
        return NextResponse.json(
          { error: 'Nome de personagem já está em uso' },
          { status: 409 }
        );
      }

      // Verificar limite de personagens por conta
      const [charCount] = await db.query(
        'SELECT COUNT(*) as total FROM `char` WHERE account_id = ?',
        [userId]
      ) as any[];

      const maxChars = 9;
      if (charCount[0].total >= maxChars) {
        return NextResponse.json(
          { error: 'Limite de personagens atingido' },
          { status: 400 }
        );
      }

      // Encontrar próximo char_num disponível
      const [usedNums] = await db.query(
        'SELECT char_num FROM `char` WHERE account_id = ?',
        [userId]
      ) as any[];
      const usedNumbers = usedNums.map((c: any) => c.char_num);
      let charNum = 0;
      while (usedNumbers.includes(charNum) && charNum < maxChars) {
        charNum++;
      }

      // Converter classe string para número (se necessário)
      const classNum = parseInt(charClass) || 0;

      // Criar personagem (campos mínimos necessários)
      const result = await db.query(
        `INSERT INTO \`char\` (account_id, char_num, name, class, base_level, job_level, zeny, 
                          str, agi, vit, int, dex, luk, max_hp, hp, max_sp, sp, 
                          status_point, skill_point, last_map, last_x, last_y, save_map, save_x, save_y)
         VALUES (?, ?, ?, ?, 1, 1, 50000, 1, 1, 1, 1, 1, 1, 40, 40, 11, 11, 48, 0, 'new_1-1', 49, 81, 'new_1-1', 49, 81)`,
        [userId, charNum, name, classNum]
      ) as any;

      // mysql2 retorna [result, fields] para INSERT
      const insertResult = Array.isArray(result) ? result[0] : result;
      const charId = insertResult.insertId;

      const [newChar] = await db.query(
        'SELECT char_id, account_id, name, class, base_level, job_level, zeny, guild_id, online FROM `char` WHERE char_id = ?',
        [charId]
      ) as any[];

      const createdChar = newChar[0];
      return NextResponse.json({
        message: 'Personagem criado com sucesso',
        character: {
          id: createdChar.char_id,
          user_id: createdChar.account_id,
          name: createdChar.name,
          class: createdChar.class.toString(),
          base_level: createdChar.base_level,
          job_level: createdChar.job_level,
          zeny: createdChar.zeny,
          guild_id: createdChar.guild_id || undefined,
          online: createdChar.online === 1,
          rate_type: rate_type,
        },
      }, { status: 201 });

    } catch (error: any) {
      console.error('Erro ao criar personagem:', error);
      return NextResponse.json(
        { error: 'Erro interno do servidor' },
        { status: 500 }
      );
    }
  })(request);
}

