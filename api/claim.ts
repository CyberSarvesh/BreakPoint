/**
 * Vercel function: POST /api/claim with {"text": "..."}.
 * Google Gemini only translates the text into condition ids. The game's engine
 * decides everything else, in the browser. The key is read from the server's
 * environment and is never sent to the browser or written to a log.
 */
import { GoogleGenAI } from "@google/genai";
import { createLimiter, handleClaim } from "../src/claimApi.js";

const MODEL = "gemini-3.5-flash-lite";
const allow = createLimiter();

async function translate(prompt: string, schema: object): Promise<string | undefined> {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const interaction = await client.interactions.create({
    model: MODEL,
    input: prompt,
    response_format: { type: "text", mime_type: "application/json", schema },
  });
  return interaction.output_text;
}

export default {
  fetch(request: Request): Promise<Response> {
    return handleClaim(request, { apiKey: process.env.GEMINI_API_KEY, allow, translate });
  },
};
