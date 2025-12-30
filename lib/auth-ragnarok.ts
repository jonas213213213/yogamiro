import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface JWTPayload {
  userId: number;
  username: string;
  role: string;
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

// Função para hash MD5 (usado pelo Ragnarok)
export function md5Hash(text: string): string {
  return crypto.createHash('md5').update(text).digest('hex');
}

// Função para comparar senha MD5
export function compareMD5Password(password: string, hash: string): boolean {
  return md5Hash(password) === hash;
}

// Converter group_id para role
export function groupIdToRole(groupId: number): string {
  if (groupId === 99) return 'admin';
  if (groupId >= 1 && groupId <= 10) return 'mod';
  return 'user';
}

// Converter role para group_id
export function roleToGroupId(role: string): number {
  if (role === 'admin') return 99;
  if (role === 'mod') return 1;
  return 0;
}

// Converter state para status
export function stateToStatus(state: number): string {
  if (state === 0) return 'active';
  if (state === 1) return 'banned';
  return 'pending';
}

// Converter status para state
export function statusToState(status: string): number {
  if (status === 'active') return 0;
  if (status === 'banned') return 1;
  return 5; // pending
}



