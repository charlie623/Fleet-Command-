'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { createHistoryStorage, HistoryMeta } from '@/lib/storage/history-storage';
import { DispatchRoute, StoredRoute } from '../lib/types';

const HISTORY_KEY = 'shrub-hut:dispatch-history';
const MAX_ITEMS = 15;

export type StoredRouteWithMeta = StoredRoute & HistoryMeta;

export interface UseDispatchHistoryReturn {
  /** All history items, newest first */
  history: StoredRouteWithMeta[];
  /** Drafts only - items NOT yet saved to Drive (no driveFileId) */
  drafts: StoredRouteWithMeta[];
  /** Add current route to history */
  addToHistory: (route: DispatchRoute) => string;
  /** Add or update - finds existing similar draft and updates it, or creates new */
  addOrUpdateHistory: (route: DispatchRoute) => string;
  /** Update an existing history item */
  updateHistoryItem: (id: string, route: DispatchRoute) => void;
  /** Mark item as saved to Drive and remove from local drafts */
  markSavedToDrive: (id: string, fileId: string, fileName: string) => void;
  /** Remove from history */
  removeFromHistory: (id: string) => void;
  /** Clear all drafts (items without driveFileId) */
  clearAllDrafts: () => void;
  /** Clear all history */
  clearAllHistory: () => void;
  /** Refresh history from localStorage */
  refresh: () => void;
  /** Get count */
  count: number;
  /** Get draft count */
  draftCount: number;
}

const storage = createHistoryStorage<StoredRoute>(HISTORY_KEY, MAX_ITEMS);

/**
 * Count valid stops (have company or address)
 */
function countValidStops(route: DispatchRoute): number {
  return route.stops.filter(s => s.company || s.address).length;
}

/**
 * Check if two routes are essentially the same draft.
 * Matches on: truck + driver + similar stop count
 */
function isSimilarRoute(a: DispatchRoute, b: DispatchRoute): boolean {
  const aTruck = a.truck?.trim().toLowerCase() || '';
  const bTruck = b.truck?.trim().toLowerCase() || '';
  const aDriver = a.driver?.trim().toLowerCase() || '';
  const bDriver = b.driver?.trim().toLowerCase() || '';

  // Must have same truck and driver
  if (aTruck !== bTruck || aDriver !== bDriver) return false;

  // If both have no truck/driver, check first stop company
  if (!aTruck && !aDriver) {
    const aFirstCompany = a.stops[0]?.company?.trim().toLowerCase() || '';
    const bFirstCompany = b.stops[0]?.company?.trim().toLowerCase() || '';
    return aFirstCompany === bFirstCompany;
  }

  return true;
}

export function useDispatchHistory(): UseDispatchHistoryReturn {
  const [history, setHistory] = useState<StoredRouteWithMeta[]>([]);

  // Compute drafts - items NOT saved to Drive
  const drafts = useMemo(
    () => history.filter((item) => !item.driveFileId),
    [history]
  );

  const refresh = useCallback(() => {
    const items = storage.loadAll();
    setHistory(items);
  }, []);

  // Load history on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  const addToHistory = useCallback(
    (route: DispatchRoute): string => {
      const storedRoute: StoredRoute = {
        route,
        stopCount: countValidStops(route),
      };

      const id = storage.add(storedRoute);
      refresh();
      return id;
    },
    [refresh]
  );

  const addOrUpdateHistory = useCallback(
    (route: DispatchRoute): string => {
      // Look for an existing similar draft (not yet saved to Drive)
      const allItems = storage.loadAll();
      const existingDraft = allItems.find(
        (item) => !item.driveFileId && isSimilarRoute(item.route, route)
      );

      if (existingDraft) {
        // Update existing draft instead of creating duplicate
        storage.update(existingDraft.id, {
          route,
          stopCount: countValidStops(route),
        } as Partial<StoredRoute>);
        refresh();
        return existingDraft.id;
      }

      // No existing draft found, create new
      return addToHistory(route);
    },
    [refresh, addToHistory]
  );

  const updateHistoryItem = useCallback(
    (id: string, route: DispatchRoute) => {
      storage.update(id, {
        route,
        stopCount: countValidStops(route),
      } as Partial<StoredRoute>);
      refresh();
    },
    [refresh]
  );

  const markSavedToDrive = useCallback(
    (id: string, _fileId: string, _fileName: string) => {
      // Remove from local storage since Drive is now the source of truth
      storage.remove(id);
      refresh();
    },
    [refresh]
  );

  const removeFromHistory = useCallback(
    (id: string) => {
      storage.remove(id);
      refresh();
    },
    [refresh]
  );

  const clearAllDrafts = useCallback(() => {
    const currentHistory = storage.loadAll();
    currentHistory.forEach((item) => {
      if (!item.driveFileId) {
        storage.remove(item.id);
      }
    });
    refresh();
  }, [refresh]);

  const clearAllHistory = useCallback(() => {
    storage.clearAll();
    refresh();
  }, [refresh]);

  return {
    history,
    drafts,
    addToHistory,
    addOrUpdateHistory,
    updateHistoryItem,
    markSavedToDrive,
    removeFromHistory,
    clearAllDrafts,
    clearAllHistory,
    refresh,
    count: history.length,
    draftCount: drafts.length,
  };
}
