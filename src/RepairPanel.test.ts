import { describe, expect, it } from "vitest";
import { LEVELS } from "./levels";

describe("why a wrong repair fails", () => {
  for (const level of LEVELS) {
    it(`level ${level.id}: both wrong options have a reason that ends in a full stop`, () => {
      expect(level.repair.whyNot).toHaveLength(2);
      for (const why of level.repair.whyNot) {
        expect(why.length).toBeGreaterThan(10);
        expect(why.endsWith(".")).toBe(true);
      }
      expect(level.repair.whyNot[0]).not.toBe(level.repair.whyNot[1]);
    });
  }
});
