'use client';

import { useCallback, useEffect, useRef } from 'react';
import { DispatchRoute } from '../lib/types';

const SESSION_KEY = 'shrub-hut:dispatch-session';
const AUTO_SAVE_DELAY = 2000; // 2 seconds debounce

export interface DispatchSession {
  route: DispatchRoute;
  updatedAt: string;
}

/**
 * Load session from localStorage.
 */
export function loadDispatchSession(): DispatchSession | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DispatchSession;
  } catch {
    return null;
  }
}

/**
 * Save session to localStorage.
 */
export function saveDispatchSession(route: DispatchRoute): void {
  if (typeof window === 'undefined') return;

  const session: DispatchSession = {
    route,
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/**
 * Clear session from localStorage.
 */
export function clearDispatchSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
}

/**
 * Check if session exists.
 */
export function hasDispatchSession(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SESSION_KEY) !== null;
}

/**
 * Check if a route has meaningful content worth saving
 */
function hasContent(route: DispatchRoute): boolean {
  // Has driver/truck info
  if (route.driver?.trim() || route.truck?.trim() || route.trailer?.trim()) {
    return true;
  }

  // Has any stop with content
  return route.stops.some(s =>
    s.company?.trim() ||
    s.address?.trim() ||
    s.contact?.trim() ||
    s.notes?.trim()
  );
}

export interface UseDispatchSessionReturn {
  /** Load saved session (call on mount) */
  loadSession: () => DispatchRoute | null;
  /** Auto-save route (debounced) */
  autoSave: (route: DispatchRoute) => void;
  /** Clear session */
  clearSession: () => void;
  /** Check if session exists */
  hasSession: () => boolean;
}

/**
 * Hook for managing dispatch session auto-save.
 */
export function useDispatchSession(): UseDispatchSessionReturn {
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const loadSession = useCallback((): DispatchRoute | null => {
    const session = loadDispatchSession();
    return session?.route ?? null;
  }, []);

  const autoSave = useCallback((route: DispatchRoute) => {
    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Debounced save
    saveTimeoutRef.current = setTimeout(() => {
      if (hasContent(route)) {
        saveDispatchSession(route);
      }
    }, AUTO_SAVE_DELAY);
  }, []);

  const clearSession = useCallback(() => {
    clearDispatchSession();
  }, []);

  const hasSession = useCallback(() => {
    return hasDispatchSession();
  }, []);

  return {
    loadSession,
    autoSave,
    clearSession,
    hasSession,
  };
}
