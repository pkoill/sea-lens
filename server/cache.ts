import fs from 'node:fs';
import path from 'node:path';

interface CacheEnvelope<T> {
  key: string;
  value: T;
  createdAt: number;
  expiresAt: number;
}

export class PersistentCache {
  private store = new Map<string, CacheEnvelope<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();
  private readonly filePath: string;
  private persistTimer: NodeJS.Timeout | null = null;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as CacheEnvelope<unknown>[];
      const now = Date.now();
      for (const item of parsed) {
        if (item && typeof item.key === 'string' && item.expiresAt > now) {
          this.store.set(item.key, item);
        }
      }
    } catch {
      // 忽略损坏的缓存文件，后续写入会自动覆盖
    }
  }

  private schedulePersist(): void {
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      try {
        const dir = path.dirname(this.filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        const now = Date.now();
        const valid: CacheEnvelope<unknown>[] = [];
        for (const entry of this.store.values()) {
          if (entry.expiresAt > now) {
            valid.push(entry);
          }
        }
        fs.writeFileSync(this.filePath, JSON.stringify(valid, null, 2), 'utf-8');
      } catch {
        // 缓存落盘失败不影响主流程
      }
    }, 300);
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    const now = Date.now();
    this.store.set(key, {
      key,
      value,
      createdAt: now,
      expiresAt: now + ttlMs,
    });
    this.schedulePersist();
  }

  async getOrCompute<T>(
    key: string,
    ttlMs: number,
    compute: () => Promise<T>,
    options?: { bypassCache?: boolean }
  ): Promise<{ value: T; hit: boolean }> {
    if (!options?.bypassCache) {
      const existing = this.get<T>(key);
      if (existing !== null) {
        return { value: existing, hit: true };
      }
    }

    const pending = this.inflight.get(key);
    if (pending) {
      const value = (await pending) as T;
      return { value, hit: false };
    }

    const task = (async () => {
      try {
        const result = await compute();
        this.set(key, result, ttlMs);
        return result;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, task);
    const value = await task;
    return { value, hit: false };
  }

  size(): number {
    const now = Date.now();
    let count = 0;
    for (const entry of this.store.values()) {
      if (entry.expiresAt > now) count += 1;
    }
    return count;
  }
}
