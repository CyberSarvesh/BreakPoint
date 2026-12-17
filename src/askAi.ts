import { MAX_TEXT } from "./claimApi";
import { type Custom, NO_LEVEL_MESSAGE, buildCustom } from "./customLevel";
import { validateClaim } from "./engine/conditions";

export const AI_BUSY = "The AI is busy. Try an example.";
export const AI_UNAVAILABLE = "AI is not available right now";

export type AiResult = { type: "level"; custom: Custom } | { type: "message"; text: string };

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const message = (text: string): AiResult => ({ type: "message", text });

/**
 * Send the typed claim to /api/claim, then check the answer here against the
 * full registry and search for a counterexample. The AI only translates; a
 * level is built only if the engine finds a counterexample.
 */
export async function askAi(text: string, fetchFn: Fetch = (u, i) => fetch(u, i)): Promise<AiResult> {
  const trimmed = text.trim();
  if (trimmed === "" || text.length > MAX_TEXT) return message(NO_LEVEL_MESSAGE);
  let response: Response;
  try {
    response = await fetchFn("/api/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
    });
  } catch {
    return message(AI_UNAVAILABLE);
  }
  if (response.status === 429) return message(AI_BUSY);
  if (response.status === 503 || response.status === 404) return message(AI_UNAVAILABLE);
  // The dev server has no function and answers with a page, not JSON.
  if (!(response.headers.get("content-type") ?? "").includes("application/json")) {
    return message(response.ok ? AI_UNAVAILABLE : NO_LEVEL_MESSAGE);
  }
  if (!response.ok) return message(NO_LEVEL_MESSAGE);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return message(NO_LEVEL_MESSAGE);
  }
  if (typeof body !== "object" || body === null || Object.keys(body).join() !== "claim") {
    return message(NO_LEVEL_MESSAGE);
  }
  const claim = validateClaim((body as { claim: unknown }).claim);
  const custom = claim && buildCustom(claim);
  return custom ? { type: "level", custom } : message(NO_LEVEL_MESSAGE);
}
