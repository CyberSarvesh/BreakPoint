import { FIRST_LEVEL, LEVELS } from "./levels";

/** The hash that shows the level list. */
export const LIST_HASH = "#levels";

/**
 * Which screen a URL hash names: a level id, or null for the level list.
 * No hash, or a level that does not exist, opens the first level.
 */
export function parseHash(hash: string): number | null {
  if (hash === LIST_HASH) return null;
  if (/^#\d+$/.test(hash)) {
    const id = Number(hash.slice(1));
    if (LEVELS.some((l) => l.id === id)) return id;
  }
  return FIRST_LEVEL;
}

/** The hash for a screen: a level id, or null for the level list. */
export const hashFor = (id: number | null): string => (id === null ? LIST_HASH : `#${id}`);
