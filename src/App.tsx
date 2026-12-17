import "katex/dist/katex.min.css";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { CurveEditor } from "./CurveEditor";
import { LevelShell } from "./LevelShell";
import {
  type CurveLevel,
  LEVELS,
  type Level,
  type MatrixLevel,
  type SeriesLevel,
  levelById,
} from "./levels";
import { overlays } from "./overlays";
import { type Route, hashFor, parseHash } from "./route";
import { ClaimScreen } from "./ClaimScreen";
import { clearProgress, loadDone, loadScores, markDone, saveDone, saveScores } from "./progress";
import { FULL, type Scores, recordScore, scoreFor, starsFor, totalScore } from "./score";
import { Stars } from "./Stars";

// The matrix and series screens are loaded only when a level needs them.
const MatrixEditor = lazy(() => import("./MatrixEditor").then((m) => ({ default: m.MatrixEditor })));
const SeriesEditor = lazy(() => import("./SeriesEditor").then((m) => ({ default: m.SeriesEditor })));

/** Shown in the place of a screen that is still loading. It keeps the room. */
function Loading() {
  return (
    <p className="loading" role="status">
      Loading...
    </p>
  );
}

type Nav = {
  focusOnMount: boolean;
  onMenu: () => void;
  /** Called once per repair, with the number of wrong picks before the right one. */
  onRepaired: (wrongPicks: number) => void;
  onNext?: () => void;
};

function CurveScreen({ level, nav }: { level: CurveLevel; nav: Nav }) {
  const [curve, setCurve] = useState(level.start);
  const [initial] = useState(level.start);
  return (
    <LevelShell
      level={level}
      result={level.check(curve)}
      onReset={() => setCurve(level.start())}
      {...nav}
    >
      <CurveEditor
        curve={curve}
        onChange={setCurve}
        slopes={level.slopes}
        nudge={level.nudge}
        marker={level.showC !== false}
        ghost={initial}
        under={overlays[level.id]?.under}
        over={overlays[level.id]?.over}
      />
    </LevelShell>
  );
}

function MatrixScreen({ level, nav }: { level: MatrixLevel; nav: Nav }) {
  const [pair, setPair] = useState(level.start);
  return (
    <LevelShell
      level={level}
      result={level.check(pair[0], pair[1])}
      onReset={() => setPair(level.start())}
      {...nav}
    >
      <Suspense fallback={<Loading />}>
        <MatrixEditor A={pair[0]} B={pair[1]} third={level.third} onChange={(a, b) => setPair([a, b])} />
      </Suspense>
    </LevelShell>
  );
}

function SeriesScreen({ level, nav }: { level: SeriesLevel; nav: Nav }) {
  const [state, setState] = useState(level.start);
  return (
    <LevelShell
      level={level}
      result={level.check(state)}
      onReset={() => setState(level.start())}
      {...nav}
    >
      <Suspense fallback={<Loading />}>
        <SeriesEditor state={state} onChange={setState} view={level.view} />
      </Suspense>
    </LevelShell>
  );
}

function Screen({ level, nav }: { level: Level; nav: Nav }) {
  if (level.kind === "curve") return <CurveScreen level={level} nav={nav} />;
  if (level.kind === "matrix") return <MatrixScreen level={level} nav={nav} />;
  return <SeriesScreen level={level} nav={nav} />;
}

export function LevelSelect(props: {
  done: number[];
  /** Best score per level. Levels repaired before scores existed have none. */
  scores?: Scores;
  onPick: (id: number) => void;
  onClaim: () => void;
  onReset: () => void;
  focusOnMount: boolean;
}) {
  const { done, scores = {}, onPick, onClaim, onReset, focusOnMount } = props;
  const ref = useRef<HTMLElement>(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);
  return (
    <main ref={ref} tabIndex={-1} className="list">
      <h1>BREAKPOINT</h1>
      <h2 className="pick">Pick a claim to break</h2>
      <p className="total">
        Score: {totalScore(scores)} / {FULL * LEVELS.length}
      </p>
      <p className="hint">
        {done.length} of {LEVELS.length} repaired
      </p>
      <ul className="levels">
        {LEVELS.map((l) => (
          <li key={l.id}>
            <button type="button" className="card" onClick={() => onPick(l.id)}>
              <span className="num">{l.id}</span>
              <span className="texts">
                <span className="name">{l.name}</span>
                <span className="claim-line">{l.short}</span>
              </span>
              <span className={done.includes(l.id) ? "tag done" : "tag"}>
                {done.includes(l.id) ? "\u2713 Repaired" : "Not yet"}
                {done.includes(l.id) && <Stars count={starsFor(scores[l.id])} />}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="card own" onClick={onClaim}>
        <span className="num">?</span>
        <span className="texts">
          <span className="name">Break my claim</span>
          <span className="claim-line">Pick a claim and the game builds a level for it</span>
        </span>
      </button>
      {done.length > 0 &&
        (asking ? (
          <div className="confirm" role="alertdialog" aria-label="Reset progress?">
            <p>Forget every level you repaired? This cannot be undone.</p>
            <div className="confirm-buttons">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  setAsking(false);
                  onReset();
                  ref.current?.focus();
                }}
              >
                Yes, reset
              </button>
              <button type="button" onClick={() => setAsking(false)}>
                Keep my progress
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="quiet" onClick={() => setAsking(true)}>
            Reset progress
          </button>
        ))}
    </main>
  );
}

/** The screen the URL names: #3 is level 3, #levels is the list, no hash is level 2 (the hook). */
function idFromHash(): Route {
  try {
    return parseHash(window.location.hash);
  } catch {
    return parseHash("");
  }
}

export function App() {
  /** The open level, or null for the level list. */
  const [id, setIdRaw] = useState<Route>(idFromHash);
  const [done, setDone] = useState(loadDone);
  const [scores, setScores] = useState(loadScores);
  /** True once the player has moved between screens, so focus should follow. */
  const [moved, setMoved] = useState(false);

  // The address bar is the source of truth: Back and Forward change the hash.
  useEffect(() => {
    const onHash = () => {
      setMoved(true);
      setIdRaw(idFromHash());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  /** Open a screen. Setting the hash adds a history entry, so Back returns here. */
  const setId = (next: Route) => {
    setMoved(true);
    setIdRaw(next);
    try {
      window.location.hash = hashFor(next);
    } catch {
      // No address bar to update; the screen still changes.
    }
  };

  const resetProgress = () => {
    setDone([]);
    setScores({});
    clearProgress();
  };

  if (id === null) {
    return (
      <LevelSelect
        done={done}
        scores={scores}
        onPick={setId}
        onClaim={() => setId("claim")}
        onReset={resetProgress}
        focusOnMount={moved}
      />
    );
  }
  if (id === "claim") return <ClaimScreen onMenu={() => setId(null)} focusOnMount={moved} />;

  const level = levelById(id);
  const next = LEVELS[LEVELS.findIndex((l) => l.id === level.id) + 1];
  const nav: Nav = {
    focusOnMount: moved,
    onMenu: () => setId(null),
    onRepaired: (wrongPicks) => {
      const d = markDone(done, level.id);
      setDone(d);
      saveDone(d);
      const s = recordScore(scores, level.id, scoreFor(wrongPicks));
      setScores(s);
      saveScores(s);
    },
    onNext: next ? () => setId(next.id) : undefined,
  };
  return <Screen key={level.id} level={level} nav={nav} />;
}
