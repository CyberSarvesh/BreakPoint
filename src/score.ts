/** Points for a level repaired with no wrong pick. */
export const FULL = 100;
/** Points lost for each wrong repair pick on that attempt. */
export const PENALTY = 25;
/** The fewest points a repaired level can give. */
export const MIN = 25;

/** Best score per level id. A repaired level with no entry has no score. */
export type Scores = Record<number, number>;

/** Points for one repair, from the number of wrong picks before the right one. */
export function scoreFor(wrongPicks: number): number {
  const wrong = Math.max(0, Math.floor(wrongPicks));
  return Math.max(MIN, FULL - PENALTY * wrong);
}

/** 3 stars for 100, 2 for 75, 1 for less, 0 for no score. */
export function starsFor(score: number | undefined): 0 | 1 | 2 | 3 {
  if (score === undefined) return 0;
  if (score >= FULL) return 3;
  if (score >= FULL - PENALTY) return 2;
  return 1;
}

export const bestOf = (old: number | undefined, next: number): number =>
  old === undefined ? next : Math.max(old, next);

/** A copy of `scores` with this level's best score kept. */
export function recordScore(scores: Scores, id: number, score: number): Scores {
  return { ...scores, [id]: bestOf(scores[id], score) };
}

export const totalScore = (scores: Scores): number =>
  Object.values(scores).reduce((sum, s) => sum + s, 0);
