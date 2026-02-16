/**
 * Generic draft storage factory for localStorage persistence.
 * Reusable across orders, field-tags, and future sections.
 */

export interface DraftMeta {
  version: number;
  savedAt: string;
}

export interface DraftStorage<T> {
  /** Load draft from localStorage, returns null if none exists */
  load(): (T & DraftMeta) | null;
  /** Save draft to localStorage */
  save(data: T): void;
  /** Clear draft from localStorage */
  clear(): void;
  /** Check if draft exists (without parsing) */
  exists(): boolean;
}

const CURRENT_VERSION = 1;

/**
 * Creates a typed draft storage utility for a given localStorage key.
 *
 * @example
 * const orderDraft = createDraftStorage<OrderDraft>('shrub-hut:order-draft');
 * orderDraft.save({ items: [...], metadata: {...} });
 * const loaded = orderDraft.load();
 */
export function createDraftStorage<T>(key: string): DraftStorage<T> {
  return {
    load(): (T & DraftMeta) | null {
      if (typeof window === 'undefined') return null;

      try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;

        const parsed = JSON.parse(raw);

        // Validate structure
        if (!parsed || typeof parsed !== 'object' || !parsed.savedAt) {
          return null;
        }

        return parsed as T & DraftMeta;
      } catch {
        // Invalid JSON or other error - return null
        return null;
      }
    },

    save(data: T): void {
      if (typeof window === 'undefined') return;

      const stored: T & DraftMeta = {
        ...data,
        version: CURRENT_VERSION,
        savedAt: new Date().toISOString(),
      };

      try {
        localStorage.setItem(key, JSON.stringify(stored));
      } catch (e) {
        // localStorage full or other error - fail silently
        console.warn('Failed to save draft:', e);
      }
    },

    clear(): void {
      if (typeof window === 'undefined') return;
      localStorage.removeItem(key);
    },

    exists(): boolean {
      if (typeof window === 'undefined') return false;
      return localStorage.getItem(key) !== null;
    },
  };
}
