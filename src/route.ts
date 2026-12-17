import { FIRST_LEVEL, LEVELS } from "./levels";

/** The hash that shows the level list. */
export const LIST_HASH = "#levels";

/** The hash that shows "Break my claim". */
export const CLAIM_HASH = "#claim";

/** A screen: a level id, the level list (null) or "Break my claim". */
export type Route = number | null | "claim";

/**
 * Which screen a URL hash names.
 * No hash, or a level that does not exist, opens the first level.
 */
export function parseHash(hash: string): Route {
  if (hash === LIST_HASH) return null;
  if (hash === CLAIM_HASH) return "claim";
  if (/^#\d+$/.test(hash)) {
    const id = Number(hash.slice(1));
    if (LEVELS.some((l) => l.id === id)) return id;
  }
  return FIRST_LEVEL;
}

/** The hash for a screen. */
export function hashFor(route: Route): string {
  if (route === null) return LIST_HASH;
  if (route === "claim") return CLAIM_HASH;
  return `#${route}`;
}
