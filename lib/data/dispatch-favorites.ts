/**
 * Customer favorites (Top 10) for quick-fill in Dispatch app
 * Source: top10.json from Charlie's Python code
 */

export interface FavoritePreset {
  name: string;
  address: string;
  phone: string;
}

export const FAVORITES: FavoritePreset[] = [
  {
    name: "Corso's Flower & Garden Center",
    address: '3404 Milan Rd, Sandusky, OH 44870',
    phone: '(800) 535-9420',
  },
  {
    name: 'GreenScapes Landscape Co - Headquarters',
    address: '4220 Winchester Pike, Columbus, OH 43232',
    phone: '(614) 837-1869',
  },
  {
    name: "Rice's Landscaping",
    address: '1651 55th St NE, Canton, OH 44721',
    phone: '(330) 915-3142',
  },
];

/**
 * Get favorites sorted alphabetically by name
 */
export function getSortedFavorites(): FavoritePreset[] {
  return [...FAVORITES].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Find favorite by name (case-insensitive)
 */
export function findFavorite(name: string): FavoritePreset | undefined {
  const lower = name.toLowerCase();
  return FAVORITES.find(f => f.name.toLowerCase() === lower);
}
