import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ message: 'Logout realizado com sucesso' });
  
  // Remover cookie
  response.cookies.delete('token');
  
  return response;
}


