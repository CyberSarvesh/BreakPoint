import { describe, expect, it } from "vitest";
import { type Store, loadDone, markDone, saveDone } from "./progress";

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
