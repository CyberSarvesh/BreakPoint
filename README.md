# BREAKPOINT

**Play it: https://break-point-jet.vercel.app/**

A web game where you beat false theorems by building the object that breaks
them. Made for Ryze Hacks 2026 (Undergraduate division).

Many first-year students can recite a theorem but cannot say when it fails.
Here each level shows a claim that sounds right and is false. You edit a
curve, a pair of matrices or a series until every condition of the claim is
true and its conclusion is false. The claim shatters. Then you repair it by
picking the missing condition.

| Level | False claim |
|---|---|
| 1 | A strict local maximum is the highest point |
| 2 | If f'(c) = 0, c is a local max or min |
| 3 | Continuous at c means differentiable at c |
| 4 | If the integral of f is 0, f is 0 everywhere |
| 5 | If f(-3) = f(3), then f' = 0 somewhere |
| 6 | If AB = 0, then A = 0 or B = 0 |
| 7 | If A and B are invertible, so is A + B |
| 8 | If the terms go to 0, the series converges |
| 9 | If A squared is 0, then A is 0 |
| 10 | If a series converges, so does the series of its sizes |
| 11 | If a series converges, so does the series of its squares |

<p>
  <img src="docs/level2-start.png" alt="Level 2 at the start: arrows point at the dot to drag" width="240">
  <img src="docs/level2-broken.png" alt="Level 2 after the claim breaks, with the ghost of the start" width="240">
  <img src="docs/level4-area.png" alt="Level 4 with the area above and below the axis marked + and -" width="240">
</p>

## How to play

1. Read the claim. It is false.
2. The lights read "Assume ... then ...". Change the object until every
   **Assume** light is on and the **Then** light is off. That is the win.
   - Curve levels: drag the dots up and down. A faint dashed ghost shows where
     the curve started.
   - Levels 3 and 5: pick a dot, use **Smooth** or **Corner**, and drag its two
     diamond handles to change the slopes.
   - Levels 6, 7 and 9: use the + and - buttons. The unit square glides to its
     new shape. Level 9 has one matrix and shows A and A squared.
   - Levels 8, 10 and 11: move the slider and the switch. On level 8, bars show
     the terms and a line shows the partial sums. On levels 10 and 11, a solid
     line shows the sums of a_n and a dashed line shows the sums of the sizes
     (level 10) or of the squares (level 11).
3. The claim breaks into pieces. Pick the condition that repairs the theorem.
   A wrong pick is crossed out and says why it fails.
4. Read the repaired theorem and the one-sentence reason, then go on.

Each level also marks the thing it is about: the area above and below the axis
and the integral (level 4), the highest point (level 1), where the slope is 0
(level 5), the two tangents at c (level 3) and whether f is above or below f(c)
beside c (level 2). All of these come from the same engine that decides the
win.

Keyboard: Tab to a dot or handle, then use the arrow keys (0.25 per press).
Touch and mouse both work, and the page does not scroll while you hold a dot.
The Back button follows the level list and the levels. Light changes are
announced to screen readers (not yet tried with a real one). With reduced
motion turned on, nothing flies or glides, and the claim is struck through
instead.

### Score

Each level is worth 100 points. Every wrong repair pick on that try costs 25,
but a repaired level always gives at least 25. After a repair the panel says
"+75 points" and shows the stars: 3 for 100, 2 for 75, 1 for less. The game
keeps your best score for each level. The level list shows the stars on each
card and your total at the top, for example "Score: 450 / 1100". Break my
claim gives no points. There is no leaderboard and no timer.

Progress (which levels you repaired) and scores are kept in your browser only.
**Reset progress** on the level list asks first and clears both.

On screens 768 px wide or more, the picture and the lights sit side by side.

## Break my claim

On the level list, **Break my claim** lets you bring your own false claim.

- Type a claim (up to 200 characters), or pick one of three examples (a
  curve, a matrix and a series claim).
- Google Gemini turns your words into conditions from a fixed list, such as
  "c is a local max" or "AB = 0". The game shows how it read you: "We read
  your claim as: If ..., then ...".
- The game's own engine then searches for an object that breaks the claim.
  If it finds one, you get a level with the usual editor, lights and shatter
  (no repair step, and it is not saved in your progress).
- If the claim does not fit the list, or the engine finds no counterexample,
  the game says "I couldn't build a level from this". It never says a claim
  is true.

Your text is sent to Google's Gemini, so don't type personal information. The
examples work without the AI.

### Key setup

The AI part runs as one Vercel function, `api/claim.ts`. It needs a Gemini API
key (the free tier is enough):

1. Get a key from [Google AI Studio](https://aistudio.google.com/apikey).
2. In your Vercel project, open **Settings, Environment Variables** and add
   `GEMINI_API_KEY` with the key as its value.
3. Redeploy.

The key stays on the server. It is never sent to the browser, stored in the
repo or written to a log. Without a key, the screen says "AI is not available
right now" and the examples still work. `npm run dev` does not run the
function, so locally you see the same message; `vercel dev` runs it if you put
the key in a local `.env` file (which git ignores).

The function takes POST only, refuses long text, limits requests per address,
and returns no error details. When the free limit is reached it says "The AI
is busy. Try an example."

## Run it

You need Node 22 or newer.

```
npm install
npm run dev
```

Open the address that Vite prints.

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the maths in `src/engine`, the level data and the screens |
| `npm run typecheck` | TypeScript check of all sources |
| `npm run build` | Static build into `dist/`, ready for any static host (for example Vercel) |
| `npm run test:e2e` | Plays every level in a real browser |

`npm run test:e2e` uses the Google Chrome that is already installed, so it
downloads nothing. It starts the dev server on port 5173, or reuses one that
is already running there. Vite refuses to start a second dev server for the
same project, so if yours runs on another port, set `E2E_PORT` to that port
(in PowerShell: `$env:E2E_PORT="3100"`).

## How it works

- Only `src/engine` decides whether a claim is broken. It has no React or DOM
  code. Curves are cubic Hermite pieces between 7 knots, with every value
  snapped to 0.25, so the checks use exact comparisons, not pixels or samples.
- Levels are data in `src/levels.ts`: the claim, a start object that does not
  break the claim, a check function and the repair options.
- Matrices are 2x2 with whole numbers from -5 to 5. Level 8 uses the rule on
  p and the alternating switch. The bars and partial sums are only a picture.
  Levels 10 and 11 use the same rule: the sizes converge when p > 1, the
  squares when p > 0.5.
- The matrix and series screens load only when a level needs them, and KaTeX
  and React are in their own files, so no file is over 500 kB.
- The AI (Google Gemini) only translates a typed claim into condition ids
  from `src/engine/conditions.ts`. It never decides whether a claim is broken;
  the engine checks the answer, searches for a counterexample and judges every
  move. There are no accounts. The only key is the server's Gemini key.

## Stack

Vite, React, TypeScript (strict), SVG, KaTeX, Vitest, Playwright, and one
Vercel function with `@google/genai` for Break my claim.

AI help used while building is listed in the hackathon disclosure.
