/**
 * Generic history storage factory for localStorage persistence.
 * Reusable across orders, field-tags, and future sections.
 */

export interface HistoryMeta {
  id: string;
  version: number;
  createdAt: string;
}

export interface HistoryStorage<T> {
  /** Load all history items, newest first */
  loadAll(): (T & HistoryMeta)[];
  /** Add item to history (auto-generates ID, enforces max limit) */
  add(data: T): string;
  /** Update existing item by ID */
  update(id: string, data: Partial<T>): boolean;
  /** Remove item by ID */
  remove(id: string): boolean;
  /** Clear all history */
  clearAll(): void;
  /** Get count without parsing all items */
  count(): number;
}

const CURRENT_VERSION = 1;
const DEFAULT_MAX_ITEMS = 20;

function generateId(): string {
  // Use crypto.randomUUID if available, fallback to timestamp + random
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Creates a typed history storage utility for a given localStorage key.
 *
 * @example
 * const orderHistory = createHistoryStorage<StoredOrder>('shrub-hut:order-history', 20);
 * const id = orderHistory.add({ items: [...], metadata: {...} });
 * const all = orderHistory.loadAll();
 */
export function createHistoryStorage<T>(
  key: string,
  maxItems: number = DEFAULT_MAX_ITEMS
): HistoryStorage<T> {
  function loadRaw(): (T & HistoryMeta)[] {
    if (typeof window === 'undefined') return [];

    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed as (T & HistoryMeta)[];
    } catch {
      return [];
    }
  }

  function saveRaw(items: (T & HistoryMeta)[]): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to save history:', e);
    }
  }

  return {
    loadAll(): (T & HistoryMeta)[] {
      const items = loadRaw();
      // Sort by createdAt descending (newest first)
      return items.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    },

    add(data: T): string {
      const items = loadRaw();
      const id = generateId();

      const newItem: T & HistoryMeta = {
        ...data,
        id,
        version: CURRENT_VERSION,
        createdAt: new Date().toISOString(),
      };

      // Add new item at beginning
      items.unshift(newItem);

      // Enforce max limit (remove oldest)
      while (items.length > maxItems) {
        items.pop();
      }

      saveRaw(items);
      return id;
    },

    update(id: string, data: Partial<T>): boolean {
      const items = loadRaw();
      const index = items.findIndex((item) => item.id === id);

      if (index === -1) return false;

      items[index] = {
        ...items[index],
        ...data,
      };

      saveRaw(items);
      return true;
    },

    remove(id: string): boolean {
      const items = loadRaw();
      const index = items.findIndex((item) => item.id === id);

      if (index === -1) return false;

      items.splice(index, 1);
      saveRaw(items);
      return true;
    },

    clearAll(): void {
      if (typeof window === 'undefined') return;
      localStorage.removeItem(key);
    },

    count(): number {
      if (typeof window === 'undefined') return 0;

      try {
        const raw = localStorage.getItem(key);
        if (!raw) return 0;

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.length : 0;
      } catch {
        return 0;
      }
    },
  };
}
