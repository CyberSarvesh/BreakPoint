import { describe, expect, it } from "vitest";
import { AI_BUSY, AI_UNAVAILABLE, askAi } from "./askAi";
import { NO_LEVEL_MESSAGE } from "./customLevel";

const respond = (status: number, body: unknown, type = "application/json") => async () =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": type } });

const good = { kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero" };

describe("askAi", () => {
  it("builds a level from a good answer", async () => {
    const r = await askAi("If AB = 0 then A = 0 or B = 0", respond(200, { claim: good }));
    expect(r.type).toBe("level");
    if (r.type === "level") expect(r.custom.claim).toEqual(good);
  });
  it("sends the text as JSON to /api/claim with POST", async () => {
    let seen: { url: string; init?: RequestInit } | undefined;
    await askAi("hello", async (url, init) => {
      seen = { url: String(url), init };
      return new Response(JSON.stringify({ claim: null }), { headers: { "content-type": "application/json" } });
    });
    expect(seen!.url).toBe("/api/claim");
    expect(seen!.init!.method).toBe("POST");
    expect(JSON.parse(String(seen!.init!.body))).toEqual({ text: "hello" });
  });
  it("says it couldn't build a level when the AI answers none", async () => {
    expect(await askAi("x", respond(200, { claim: null }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
  });
  it("says it couldn't build a level when the search finds nothing (a true claim)", async () => {
    const trueClaim = { kind: "series", assume: ["all-positive", "converges"], then: "absolutely" };
    expect(await askAi("x", respond(200, { claim: trueClaim }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
  });
  it("re-checks the answer against the registry", async () => {
    const bad = { kind: "curve", assume: ["ab-zero"], then: "differentiable" };
    expect(await askAi("x", respond(200, { claim: bad }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
    expect(await askAi("x", respond(200, { claim: good, extra: 1 }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
  });
  it("says it couldn't build a level on garbage or a server error", async () => {
    expect(await askAi("x", respond(200, "<<garbage"))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
    expect(await askAi("x", respond(500, { error: "failed" }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
    expect(await askAi("x", respond(502, { error: "failed" }))).toEqual({ type: "message", text: NO_LEVEL_MESSAGE });
  });
  it("says the AI is busy on a 429", async () => {
    expect(await askAi("x", respond(429, { error: "busy" }))).toEqual({ type: "message", text: AI_BUSY });
  });
  it("says the AI is not available with no key, no function or no network", async () => {
    expect(await askAi("x", respond(503, { error: "unavailable" }))).toEqual({ type: "message", text: AI_UNAVAILABLE });
    expect(await askAi("x", respond(404, "Not found", "text/plain"))).toEqual({ type: "message", text: AI_UNAVAILABLE });
    expect(await askAi("x", respond(200, "<!doctype html>", "text/html"))).toEqual({ type: "message", text: AI_UNAVAILABLE });
    expect(
      await askAi("x", async () => {
        throw new TypeError("network");
      }),
    ).toEqual({ type: "message", text: AI_UNAVAILABLE });
  });
  it("does not call the server for empty or long text", async () => {
    let calls = 0;
    const f = async () => (calls++, new Response("{}"));
    expect((await askAi("   ", f)).type).toBe("message");
    expect((await askAi("x".repeat(201), f)).type).toBe("message");
    expect(calls).toBe(0);
  });
  it("uses the exact sentences", () => {
    expect(AI_BUSY).toBe("The AI is busy. Try an example.");
    expect(AI_UNAVAILABLE).toBe("AI is not available right now");
  });
});
