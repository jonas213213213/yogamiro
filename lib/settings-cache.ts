// Cache compartilhado para configurações
let cache: { data: any; timestamp: number } | null = null;
const CACHE_DURATION = 30000; // 30 segundos

export function getCache() {
  return cache;
}

export function setCache(data: any) {
  cache = {
    data,
    timestamp: Date.now(),
  };
}

export function invalidateCache() {
  cache = null;
}

export function isCacheValid(): boolean {
  if (!cache) return false;
  const now = Date.now();
  return (now - cache.timestamp) < CACHE_DURATION;
}

export function getCachedData() {
  return cache?.data || null;
}


