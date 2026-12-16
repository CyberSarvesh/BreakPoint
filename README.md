# BREAKPOINT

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

<p>
  <img src="docs/level2-start.png" alt="Level 2 at the start" width="240">
  <img src="docs/level2-broken.png" alt="Level 2 after the claim breaks" width="240">
  <img src="docs/level5-handles.png" alt="Level 5 with slope handles" width="240">
</p>

## How to play

1. Read the claim. It is false.
2. Change the object until the lights for the conditions are on and the
   light for the conclusion is off. On the curve levels, drag the dots up and
   down. On levels 3 and 5, pick a dot, then use **Smooth** or **Corner** and
   drag its two diamond handles to change the slopes. On levels 6 and 7, use
   the + and - buttons. On level 8, move the slider and the switch.
3. The claim shatters. Pick the condition that repairs the theorem.
4. Read the repaired theorem and the one-sentence reason, then go on.

Keyboard: Tab to a dot or handle, then use the arrow keys (0.25 per press).
Touch and mouse both work, and the page does not scroll while you hold a dot.
Light changes are announced to screen readers (not yet tried with a real one). With reduced motion turned on,
the claim is struck through instead of shattering.

Progress (which levels you repaired) is kept in your browser only.

## Run it

You need Node 22 or newer.

```
npm install
npm run dev
```

Open the address that Vite prints.

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the maths in `src/engine` and the level data |
| `npm run typecheck` | TypeScript check of all sources |
| `npm run build` | Static build into `dist/`, ready for any static host (for example Vercel) |
| `npm run test:e2e` | Plays every level in a real browser |

`npm run test:e2e` uses the Google Chrome that is already installed, so it
downloads nothing. It starts the dev server on port 5173, or reuses one that
is already running there. Vite refuses to start a second dev server for the
same project on another port, so run it on 5173 (the default) or stop it.

## How it works

- Only `src/engine` decides whether a claim is broken. It has no React or DOM
  code. Curves are cubic Hermite pieces between 7 knots, with every value
  snapped to 0.25, so the checks use exact comparisons, not pixels or samples.
- Levels are data in `src/levels.ts`: the claim, a start object that does not
  break the claim, a check function and the repair options.
- Matrices are 2x2 with whole numbers from -5 to 5. Level 8 uses the rule on
  p and the alternating switch. The partial-sum plot is only a picture.
- No AI decides anything in the game, and there are no keys or accounts.

## Stack

Vite, React, TypeScript (strict), SVG, KaTeX, Vitest, Playwright.

AI help used while building is listed in the hackathon disclosure.
