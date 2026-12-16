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

export function markDone(done: number[], id: number): number[] {
  return done.includes(id) ? done : [...done, id].sort((a, b) => a - b);
}
