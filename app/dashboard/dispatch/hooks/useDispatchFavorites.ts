'use client';

import { useState, useEffect, useCallback } from 'react';
import { FavoritePreset, FAVORITES } from '@/lib/data/dispatch-favorites';

const STORAGE_KEY = 'dispatch-custom-favorites';

export interface UseDispatchFavoritesReturn {
  /** All favorites (static + custom), sorted alphabetically */
  favorites: FavoritePreset[];
  /** Just the custom favorites */
  customFavorites: FavoritePreset[];
  /** Add or update a custom favorite */
  saveFavorite: (favorite: FavoritePreset) => void;
  /** Remove a custom favorite by name */
  removeFavorite: (name: string) => void;
  /** Check if a name exists in custom favorites */
  isCustomFavorite: (name: string) => boolean;
}

/**
 * Hook for managing dispatch favorites with localStorage persistence
 * Merges static favorites with user's custom favorites
 */
export function useDispatchFavorites(): UseDispatchFavoritesReturn {
  const [customFavorites, setCustomFavorites] = useState<FavoritePreset[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCustomFavorites(parsed);
        }
      }
    } catch (error) {
      console.error('Failed to load custom favorites:', error);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when custom favorites change
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customFavorites));
    } catch (error) {
      console.error('Failed to save custom favorites:', error);
    }
  }, [customFavorites, isLoaded]);

  // Merge static and custom favorites, sorted alphabetically
  const favorites: FavoritePreset[] = [...FAVORITES, ...customFavorites].sort(
    (a, b) => a.name.localeCompare(b.name)
  );

  const saveFavorite = useCallback((favorite: FavoritePreset) => {
    setCustomFavorites(prev => {
      // Check if it already exists (update) or is new (add)
      const existingIndex = prev.findIndex(
        f => f.name.toLowerCase() === favorite.name.toLowerCase()
      );

      if (existingIndex >= 0) {
        // Update existing
        const updated = [...prev];
        updated[existingIndex] = favorite;
        return updated;
      } else {
        // Add new
        return [...prev, favorite];
      }
    });
  }, []);

  const removeFavorite = useCallback((name: string) => {
    setCustomFavorites(prev =>
      prev.filter(f => f.name.toLowerCase() !== name.toLowerCase())
    );
  }, []);

  const isCustomFavorite = useCallback((name: string) => {
    return customFavorites.some(
      f => f.name.toLowerCase() === name.toLowerCase()
    );
  }, [customFavorites]);

  return {
    favorites,
    customFavorites,
    saveFavorite,
    removeFavorite,
    isCustomFavorite,
  };
}
