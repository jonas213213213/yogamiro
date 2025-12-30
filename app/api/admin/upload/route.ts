import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    if (!user || (user.role !== 'admin' && user.role !== 'mod')) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 403 }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (error: any) {
      console.error('Erro ao ler FormData:', error);
      return NextResponse.json(
        { error: 'Erro ao processar dados do formulário', details: error.message },
        { status: 400 }
      );
    }

    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'general';

    if (!file) {
      return NextResponse.json(
        { error: 'Nenhum arquivo enviado' },
        { status: 400 }
      );
    }

    // Validar tipo de arquivo
    const allowedTypes = ['image/png', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'];
    const allowedExtensions = ['.png', '.svg', '.cur', '.ico'];
    
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    const isValidType = file.type.startsWith('image/') && (
      allowedTypes.includes(file.type) || 
      allowedExtensions.includes(fileExtension)
    );
    
    if (!isValidType) {
      return NextResponse.json(
        { error: 'Formato inválido. Use PNG, SVG, CUR ou ICO' },
        { status: 400 }
      );
    }

    // Validar tamanho (máximo 2MB para cursor - menor que outras imagens)
    const maxSize = folder === 'visual' && file.name.toLowerCase().includes('cursor') 
      ? 2 * 1024 * 1024  // 2MB para cursor
      : 5 * 1024 * 1024; // 5MB para outras imagens
    
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `Arquivo muito grande. Máximo ${maxSize / (1024 * 1024)}MB` },
        { status: 400 }
      );
    }

    // Criar nome único para o arquivo
    const timestamp = Date.now();
    const originalName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${timestamp}_${originalName}`;
    
    // Caminho da pasta de uploads
    const uploadsDir = join(process.cwd(), 'public', 'uploads', folder);
    
    // Criar pasta se não existir
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Caminho completo do arquivo
    const filePath = join(uploadsDir, fileName);

    // Converter File para Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Salvar arquivo
    await writeFile(filePath, buffer);

    // URL do arquivo
    const fileUrl = `/uploads/${folder}/${fileName}`;

    return NextResponse.json({
      message: 'Arquivo enviado com sucesso',
      url: fileUrl,
      fileName: fileName,
      originalName: originalName,
    });

  } catch (error: any) {
    console.error('Erro ao fazer upload:', error);
    console.error('Stack:', error.stack);
    
    // Mensagens de erro mais específicas
    let errorMessage = 'Erro ao fazer upload do arquivo';
    if (error.code === 'ENOENT') {
      errorMessage = 'Erro ao criar diretório de upload';
    } else if (error.code === 'EACCES') {
      errorMessage = 'Sem permissão para escrever no diretório';
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

