import { useState, useEffect, useCallback } from 'react';
import { z } from 'zod';
import { FavoriteDesignItem } from '../types/catalog';
import { safeImageUrl } from './urlSafety';

const STORAGE_KEY = 'samartex_favorite_designs_v1';
const FAVORITES_EVENT = 'samartex:favorites-updated';

const favoriteItemSchema = z.object({
  designId: z.string().min(1).max(80),
  designCode: z.string().min(1).max(40),
  designNumber: z.number().int().min(1).max(3),
  thumbnailUrl: z.string().max(500).transform((u) => safeImageUrl(u)),
  imageUrl: z.string().max(500).transform((u) => safeImageUrl(u)),
  colorName: z.string().min(1).max(80),
  colorSlug: z.string().min(1).max(80),
  catalogName: z.string().min(1).max(100),
  catalogSlug: z.string().min(1).max(100),
  categoryName: z.string().min(1).max(80),
  categorySlug: z.string().min(1).max(80),
});

const favoritesListSchema = z.array(favoriteItemSchema).max(60);

export function readFavorites(): FavoriteDesignItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const validated = favoritesListSchema.safeParse(parsed);
    return validated.success ? validated.data : [];
  } catch {
    return [];
  }
}

export function writeFavorites(items: FavoriteDesignItem[]): void {
  try {
    const validated = favoritesListSchema.safeParse(items);
    const safeItems = validated.success ? validated.data : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeItems));
    window.dispatchEvent(new CustomEvent(FAVORITES_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteDesignItem[]>(() => readFavorites());

  useEffect(() => {
    const sync = () => setFavorites(readFavorites());
    window.addEventListener(FAVORITES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleFavorite = useCallback((item: FavoriteDesignItem): boolean => {
    const current = readFavorites();
    const exists = current.some((f) => f.designId === item.designId);
    const next = exists
      ? current.filter((f) => f.designId !== item.designId)
      : [...current, item];
    writeFavorites(next);
    setFavorites(next);
    return !exists;
  }, []);

  const removeFavorite = useCallback((designId: string) => {
    const next = readFavorites().filter((f) => f.designId !== designId);
    writeFavorites(next);
    setFavorites(next);
  }, []);

  const isFavorite = useCallback(
    (designId: string) => favorites.some((f) => f.designId === designId),
    [favorites]
  );

  return { favorites, toggleFavorite, removeFavorite, isFavorite };
}
