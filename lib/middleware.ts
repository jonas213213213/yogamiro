import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, JWTPayload } from './auth';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

export async function authenticate(
  request: NextRequest
): Promise<JWTPayload | null> {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') ||
                  request.cookies.get('token')?.value;

    if (!token) {
      return null;
    }

    return verifyToken(token);
  } catch (error) {
    // Se houver qualquer erro na autenticação, retornar null
    console.error('Erro na autenticação:', error);
    return null;
  }
}

export function requireAuth(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    const user = await authenticate(req);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const authReq = req as AuthenticatedRequest;
    authReq.user = user;
    
    return handler(authReq);
  };
}

export function requireAdmin(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    const user = await authenticate(req);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    if (user.role !== 'admin' && user.role !== 'mod') {
      return NextResponse.json(
        { error: 'Acesso negado. Permissões de administrador necessárias.' },
        { status: 403 }
      );
    }

    const authReq = req as AuthenticatedRequest;
    authReq.user = user;
    
    return handler(authReq);
  };
}


