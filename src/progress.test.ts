import { describe, expect, it } from "vitest";
import { type Store, clearProgress, loadDone, loadScores, markDone, saveDone, saveScores } from "./progress";

const memory = (initial?: string): Store & { value: string | null } => ({
  value: initial ?? null,
  getItem() {
    return this.value;
  },
  setItem(_k, v) {
    this.value = v;
  },
});

const broken: Store = {
  getItem() {
    throw new Error("storage is blocked");
  },
  setItem() {
    throw new Error("storage is blocked");
  },
};

describe("scores", () => {
  it("start empty, and save and load", () => {
    const s = memory();
    expect(loadScores(s)).toEqual({});
    saveScores({ 2: 100, 5: 50 }, s);
    expect(loadScores(s)).toEqual({ 2: 100, 5: 50 });
  });
  it("use their own key, next to progress", () => {
    const store = new Map<string, string>();
    const s: Store = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) };
    saveDone([2], s);
    saveScores({ 2: 75 }, s);
    expect([...store.keys()].sort()).toEqual(["breakpoint.progress", "breakpoint.scores"]);
    expect(loadDone(s)).toEqual([2]);
  });
  it("ignore bad saved data", () => {
    expect(loadScores(memory("not json"))).toEqual({});
    expect(loadScores(memory("[1,2]"))).toEqual({});
    expect(loadScores(memory("null"))).toEqual({});
    // Keeps only whole-number ids with scores the rules can give.
    expect(loadScores(memory('{"2":100,"3":"x","4":-5,"5":60,"x":100,"6":25,"7":1e9,"1.5":75}'))).toEqual({
      2: 100,
      6: 25,
    });
  });
  it("do not throw when storage is blocked", () => {
    expect(loadScores(broken)).toEqual({});
    expect(() => saveScores({ 1: 100 }, broken)).not.toThrow();
  });
  it("a level repaired before scores existed is still repaired, with no score", () => {
    const s = memory('[3]');
    expect(loadDone(s)).toEqual([3]);
    expect(loadScores(s)[3]).toBeUndefined();
  });
  it("clearProgress clears both progress and scores", () => {
    const store = new Map<string, string>();
    const s: Store = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) };
    saveDone([1, 2], s);
    saveScores({ 1: 100 }, s);
    clearProgress(s);
    expect(loadDone(s)).toEqual([]);
    expect(loadScores(s)).toEqual({});
  });
});

describe("progress", () => {
  it("starts empty", () => expect(loadDone(memory())).toEqual([]));
  it("saves and loads", () => {
    const s = memory();
    saveDone([3, 1], s);
    expect(loadDone(s)).toEqual([1, 3]);
  });
  it("ignores junk in storage", () => {
    expect(loadDone(memory("not json"))).toEqual([]);
    expect(loadDone(memory('{"a":1}'))).toEqual([]);
    expect(loadDone(memory('[1,"x",null,2,2]'))).toEqual([1, 2]);
  });
  it("does not throw when storage is blocked", () => {
    expect(loadDone(broken)).toEqual([]);
    expect(() => saveDone([1], broken)).not.toThrow();
  });
  it("markDone adds once, in order, without changing the input", () => {
    const before = [3];
    expect(markDone(before, 1)).toEqual([1, 3]);
    expect(markDone([1, 3], 3)).toEqual([1, 3]);
    expect(before).toEqual([3]);
  });
});
