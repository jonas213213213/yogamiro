// Cache em memória para configurações (client-side)
// Persiste entre navegações de páginas

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresIn: number; // em milissegundos
}

class SettingsCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private readonly DEFAULT_EXPIRY = 5 * 60 * 1000; // 5 minutos

  set<T>(key: string, data: T, expiresIn?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiresIn: expiresIn || this.DEFAULT_EXPIRY,
    });
  }

  // Expor cache para verificação de idade (usado em app/page.tsx)
  getCacheEntry(key: string): CacheEntry<any> | undefined {
    const entry = this.cache.get(key);
    if (!entry) {
      return undefined;
    }
    
    // Verificar se expirou
    const age = Date.now() - entry.timestamp;
    if (age > entry.expiresIn) {
      return undefined;
    }
    
    return entry;
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }

    const age = Date.now() - entry.timestamp;
    if (age > entry.expiresIn) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) {
      return false;
    }

    const age = Date.now() - entry.timestamp;
    if (age > entry.expiresIn) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

// Instância global do cache
export const settingsCache = new SettingsCache();

