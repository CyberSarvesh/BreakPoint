import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { CurveEditor } from "./CurveEditor";
import { type Custom, EXAMPLES, NO_LEVEL_MESSAGE, buildCustom, escapeHtml, lightsFor, thirdFor, viewFor } from "./customLevel";
import type { Claim, ClaimObject, MatrixPair } from "./engine/conditions";
import { sentence } from "./engine/conditions";
import type { Curve } from "./engine/curve";
import type { SeriesState } from "./engine/series";
import { LevelShell } from "./LevelShell";

// Loaded only when a custom claim needs them, like the matrix and series levels.
const MatrixEditor = lazy(() => import("./MatrixEditor").then((m) => ({ default: m.MatrixEditor })));
const SeriesEditor = lazy(() => import("./SeriesEditor").then((m) => ({ default: m.SeriesEditor })));

const KIND_MARK = { curve: "f", matrix: "A", series: "\u03A3" } as const;

/** Play a custom claim: the normal editor, lights and shatter, and no repair step. */
export function CustomPlay(props: { custom: Custom; onMenu: () => void; focusOnMount: boolean }) {
  const { custom, onMenu, focusOnMount } = props;
  const { claim } = custom;
  const [object, setObject] = useState<ClaimObject>(custom.start);
  const level = {
    claim: `<span class="reading">We read your claim as:</span> ${escapeHtml(custom.reading)}`,
    hint: "Find an object that makes every Assume light yes and the Then light no.",
  };

  return (
    <LevelShell
      level={level}
      result={lightsFor(claim, object)}
      onReset={() => setObject(custom.start)}
      onMenu={onMenu}
      focusOnMount={focusOnMount}
    >
      {claim.kind === "curve" && (
        <CurveEditor
          curve={object as Curve}
          onChange={setObject}
          slopes
          ghost={custom.start as Curve}
        />
      )}
      {claim.kind === "matrix" && (
        <Suspense fallback={<p className="loading" role="status">Loading...</p>}>
          <MatrixEditor
            A={(object as MatrixPair).A}
            B={(object as MatrixPair).B}
            third={thirdFor(claim)}
            onChange={(A, B) => setObject({ A, B })}
          />
        </Suspense>
      )}
      {claim.kind === "series" && (
        <Suspense fallback={<p className="loading" role="status">Loading...</p>}>
          <SeriesEditor state={object as SeriesState} onChange={setObject} view={viewFor(claim)} />
        </Suspense>
      )}
    </LevelShell>
  );
}

/** "Break my claim": pick an example, and the game builds a level from it if it can. */
export function ClaimScreen(props: { onMenu: () => void; focusOnMount: boolean }) {
  const { onMenu, focusOnMount } = props;
  const [custom, setCustom] = useState<Custom | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);

  const pick = (claim: Claim) => {
    const built = buildCustom(claim);
    setFailed(built === null);
    setCustom(built);
    setRound((r) => r + 1);
  };

  if (custom) {
    return <CustomPlay key={round} custom={custom} onMenu={onMenu} focusOnMount />;
  }

  return (
    <main ref={ref} tabIndex={-1} className="list">
      <header className="top">
        <button type="button" className="menu" onClick={onMenu}>
          Levels
        </button>
        <h1>BREAKPOINT</h1>
      </header>
      <h2 className="pick">Break my claim</h2>
      <p className="hint">Pick a claim. The game builds a level from it, if it can.</p>
      <ul className="levels">
        {EXAMPLES.map((e) => (
          <li key={e.name}>
            <button type="button" className="card" onClick={() => pick(e.claim)}>
              <span className="num">{KIND_MARK[e.claim.kind]}</span>
              <span className="texts">
                <span className="name">{e.name}</span>
                <span className="claim-line">{sentence(e.claim)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {failed && (
        <p className="try" role="status">
          {NO_LEVEL_MESSAGE}
        </p>
      )}
    </main>
  );
}
