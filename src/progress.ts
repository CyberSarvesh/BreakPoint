import { FULL, MIN, PENALTY, type Scores } from "./score";

const KEY = "breakpoint.progress";

export type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void };

function browserStore(): Store | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Ids of the levels the player has repaired. Never throws. */
export function loadDone(store: Store | undefined = browserStore()): number[] {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const ids = data.filter((x): x is number => typeof x === "number" && Number.isInteger(x));
    return [...new Set(ids)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

/** Remember the repaired levels. Never throws. */
export function saveDone(done: number[], store: Store | undefined = browserStore()): void {
  try {
    store?.setItem(KEY, JSON.stringify([...new Set(done)].sort((a, b) => a - b)));
  } catch {
    // Private mode or full storage: progress just won't be kept.
  }
}

const SCORE_KEY = "breakpoint.scores";

/** Scores the rules can give: 100 down to 25, in steps of 25. */
const isValidScore = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= MIN && v <= FULL && (FULL - v) % PENALTY === 0;

/** Best score per level. Bad saved data is ignored. Never throws. */
export function loadScores(store: Store | undefined = browserStore()): Scores {
  try {
    const raw = store?.getItem(SCORE_KEY);
    if (!raw) return {};
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
    const out: Scores = {};
    for (const [key, value] of Object.entries(data)) {
      if (/^\d+$/.test(key) && isValidScore(value)) out[Number(key)] = value;
    }
    return out;
  } catch {
    return {};
  }
}

/** Remember the best scores. Never throws. */
export function saveScores(scores: Scores, store: Store | undefined = browserStore()): void {
  try {
    store?.setItem(SCORE_KEY, JSON.stringify(scores));
  } catch {
    // Private mode or full storage: scores just won't be kept.
  }
}

/** Forget every repaired level and every score. Never throws. */
export function clearProgress(store: Store | undefined = browserStore()): void {
  saveDone([], store);
  saveScores({}, store);
}

export function markDone(done: number[], id: number): number[] {
  return done.includes(id) ? done : [...done, id].sort((a, b) => a - b);
}
