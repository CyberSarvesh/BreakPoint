import { describe, expect, it } from "vitest";
import {
  MAX_TEXT,
  RATE_LIMIT,
  buildPrompt,
  claimSchema,
  createLimiter,
  handleClaim,
  parseAnswer,
} from "./claimApi";
import { CONDITIONS, validateClaim } from "./engine/conditions";
import { CLAIM_KINDS, CONDITION_IDS } from "./engine/conditionIds";

const good = { kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero" };

describe("the id list for the server matches the registry", () => {
  it("has the same ids and labels, in the same order", () => {
    for (const kind of CLAIM_KINDS) {
      expect(CONDITION_IDS[kind].map(([id, label]) => ({ id, label }))).toEqual(
        CONDITIONS[kind].map(({ id, label }) => ({ id, label })),
      );
    }
  });
});

describe("claimSchema", () => {
  const schema = claimSchema() as {
    properties: Record<string, { enum?: string[]; items?: { enum: string[] } }>;
    required: string[];
    additionalProperties: boolean;
  };
  it("allows only kind, assume and then, all required", () => {
    expect(Object.keys(schema.properties).sort()).toEqual(["assume", "kind", "then"]);
    expect([...schema.required].sort()).toEqual(["assume", "kind", "then"]);
    expect(schema.additionalProperties).toBe(false);
  });
  it("lists every kind plus none, and every id, as enums", () => {
    expect(schema.properties.kind.enum).toEqual(["curve", "matrix", "series", "none"]);
    const all = CLAIM_KINDS.flatMap((k) => CONDITION_IDS[k].map(([id]) => id));
    expect(schema.properties.assume.items!.enum).toEqual(all);
    expect(schema.properties.then.enum).toEqual(["", ...all]);
  });
});

describe("buildPrompt", () => {
  const prompt = buildPrompt("If AB is 0 then A or B is 0");
  it("lists every id with its label", () => {
    for (const kind of CLAIM_KINDS) for (const [id, label] of CONDITION_IDS[kind]) expect(prompt).toContain(`${id}: ${label}`);
  });
  it("says to answer none unless the claim means exactly these conditions, and not to judge it", () => {
    expect(prompt).toMatch(/none/);
    expect(prompt).toMatch(/exactly/);
    expect(prompt).toMatch(/Do not judge whether the claim is true/);
  });
  it("puts the student's text last, marked off", () => {
    expect(prompt.trimEnd().endsWith("<<<If AB is 0 then A or B is 0>>>")).toBe(true);
  });
});

describe("parseAnswer", () => {
  it("returns the claim for a good answer", () => {
    expect(parseAnswer(JSON.stringify(good))).toEqual({ ok: true, claim: good });
  });
  it("returns none for a none answer", () => {
    expect(parseAnswer(JSON.stringify({ kind: "none", assume: [], then: "" }))).toEqual({ ok: true, claim: null });
  });
  it("fails on a missing, empty, cut-off or wrong answer", () => {
    for (const bad of [
      undefined,
      "",
      '{"kind":"matrix","assume":["ab-zero"],"then":"a-or',
      "not json",
      "[]",
      JSON.stringify({ kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero", extra: 1 }),
      JSON.stringify({ kind: "matrix", assume: ["continuous"], then: "a-zero" }),
      JSON.stringify({ kind: "curve", assume: [], then: "differentiable" }),
      JSON.stringify({ kind: "curve", assume: ["continuous"], then: "continuous" }),
      JSON.stringify({ kind: "none", assume: ["a-zero"], then: "" }),
    ])
      expect(parseAnswer(bad), String(bad)).toEqual({ ok: false });
  });
  it("only ever returns claims the full registry also accepts", () => {
    const r = parseAnswer(JSON.stringify(good));
    expect(r.ok && r.claim && validateClaim(r.claim)).toEqual(good);
  });
});

describe("createLimiter", () => {
  it("allows a few requests per address in a window, then says no", () => {
    let now = 0;
    const allow = createLimiter(() => now);
    for (let i = 0; i < RATE_LIMIT.count; i++) expect(allow("1.1.1.1")).toBe(true);
    expect(allow("1.1.1.1")).toBe(false);
    expect(allow("2.2.2.2")).toBe(true);
    now += RATE_LIMIT.windowMs + 1;
    expect(allow("1.1.1.1")).toBe(true);
  });
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://x.test/api/claim", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const deps = (over: Partial<Parameters<typeof handleClaim>[1]> = {}) => ({
  apiKey: "test-key",
  allow: () => true,
  translate: async () => JSON.stringify(good),
  ...over,
});

const read = async (r: Response) => ({ status: r.status, body: await r.json() });

describe("handleClaim", () => {
  it("returns the claim for a good request", async () => {
    expect(await read(await handleClaim(post({ text: "If AB = 0 ..." }), deps()))).toEqual({
      status: 200,
      body: { claim: good },
    });
  });
  it("returns claim null when the AI answers none", async () => {
    const r = await handleClaim(post({ text: "hello" }), deps({ translate: async () => '{"kind":"none","assume":[],"then":""}' }));
    expect(await read(r)).toEqual({ status: 200, body: { claim: null } });
  });
  it("rejects anything but POST", async () => {
    const r = await handleClaim(new Request("https://x.test/api/claim"), deps());
    expect(r.status).toBe(405);
  });
  it("rejects empty, long or badly shaped input without calling the AI", async () => {
    let calls = 0;
    const d = deps({ translate: async () => (calls++, JSON.stringify(good)) });
    for (const body of [{}, { text: "" }, { text: 5 }, { text: "x".repeat(MAX_TEXT + 1) }, "not json", [1]]) {
      const r = await handleClaim(post(body), d);
      expect(r.status, JSON.stringify(body)).toBe(400);
    }
    expect(calls).toBe(0);
  });
  it("says unavailable when there is no key, without calling the AI", async () => {
    let calls = 0;
    const r = await handleClaim(post({ text: "a claim" }), deps({ apiKey: undefined, translate: async () => (calls++, "") }));
    expect(await read(r)).toEqual({ status: 503, body: { error: "unavailable" } });
    expect(calls).toBe(0);
  });
  it("says busy when this address asks too often", async () => {
    const r = await handleClaim(post({ text: "a claim" }), deps({ allow: () => false }));
    expect(await read(r)).toEqual({ status: 429, body: { error: "busy" } });
  });
  it("says busy, once and with no retry, when the AI's free limit is reached", async () => {
    let calls = 0;
    const r = await handleClaim(
      post({ text: "a claim" }),
      deps({
        translate: async () => {
          calls++;
          throw Object.assign(new Error("quota"), { status: 429 });
        },
      }),
    );
    expect(await read(r)).toEqual({ status: 429, body: { error: "busy" } });
    expect(calls).toBe(1);
  });
  it("hides error details from the browser", async () => {
    const r = await handleClaim(
      post({ text: "a claim" }),
      deps({
        translate: async () => {
          throw new Error("secret detail test-key");
        },
      }),
    );
    const { status, body } = await read(r);
    expect(status).toBe(502);
    expect(body).toEqual({ error: "failed" });
    expect(JSON.stringify(body)).not.toContain("secret");
  });
  it("fails on a garbage or cut-off answer", async () => {
    for (const out of ["nope", '{"kind":"matrix"', ""]) {
      const r = await handleClaim(post({ text: "a claim" }), deps({ translate: async () => out }));
      expect(await read(r)).toEqual({ status: 502, body: { error: "failed" } });
    }
  });
  it("uses the first forwarded address for the limit", async () => {
    const seen: string[] = [];
    await handleClaim(
      post({ text: "a claim" }, { "x-forwarded-for": "9.9.9.9, 10.0.0.1" }),
      deps({ allow: (ip) => (seen.push(ip), true) }),
    );
    expect(seen).toEqual(["9.9.9.9"]);
  });
});

describe("claims worded without the point c", () => {
  it("tells the AI that 'every continuous function' means at c", () => {
    expect(buildPrompt("x")).toContain('"Every continuous function is differentiable"');
  });
});
