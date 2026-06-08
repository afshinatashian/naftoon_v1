import NodeCache from 'node-cache';

/**
 * Cache abstraction layer.
 *
 * Phase 1–4: Uses node-cache (in-memory, single process).
 * Phase 5+:  Will be swapped for Redis (shared cache, pub/sub for SSE).
 *
 * The interface stays the same — callers won't need to change.
 */

const cache = new NodeCache({
  stdTTL: 600,       // Default TTL: 10 minutes
  checkperiod: 120,  // Check for expired keys every 2 minutes
  useClones: false,  // Return references (faster, but don't mutate cached objects)
});

export const cacheService = {
  /**
   * Get a value from cache.
   * Returns undefined if key doesn't exist or has expired.
   */
  get<T>(key: string): T | undefined {
    return cache.get<T>(key);
  },

  /**
   * Set a value in cache with optional TTL (seconds).
   * If ttl is 0, the value never expires.
   */
  set<T>(key: string, value: T, ttl?: number): boolean {
    if (ttl !== undefined) {
      return cache.set(key, value, ttl);
    }
    return cache.set(key, value);
  },

  /**
   * Delete one or more keys from cache.
   */
  del(keys: string | string[]): number {
    return cache.del(keys);
  },

  /**
   * Delete all keys matching a prefix.
   * Useful for invalidating a group of related keys.
   * Example: cacheService.delByPrefix('products:') clears all product cache.
   */
  delByPrefix(prefix: string): number {
    const keys = cache.keys().filter((k) => k.startsWith(prefix));
    return cache.del(keys);
  },

  /**
   * Flush the entire cache.
   */
  flush(): void {
    cache.flushAll();
  },

  /**
   * Get cache statistics (hits, misses, keys count).
   */
  stats() {
    return cache.getStats();
  },
};
