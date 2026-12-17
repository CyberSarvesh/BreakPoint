import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { CurveEditor } from "./CurveEditor";
import { type Custom, EXAMPLES, NO_LEVEL_MESSAGE, buildCustom, escapeHtml, lightsFor, thirdFor, viewFor } from "./customLevel";
import type { Claim, ClaimObject, MatrixPair } from "./engine/conditions";
import { sentence } from "./engine/conditions";
import type { Curve } from "./engine/curve";
import type { SeriesState } from "./engine/series";
import { LevelShell } from "./LevelShell";
import { askAi } from "./askAi";
import { MAX_TEXT } from "./claimApi";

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

/** The note shown under the text box, word for word. */
export const PRIVACY_NOTE = "Your text is sent to Google's Gemini. Don't type personal information.";

/** "Break my claim": type a claim or pick an example, and the game builds a level from it if it can. */
export function ClaimScreen(props: { onMenu: () => void; focusOnMount: boolean }) {
  const { onMenu, focusOnMount } = props;
  const [custom, setCustom] = useState<Custom | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [round, setRound] = useState(0);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);

  const pick = (claim: Claim) => {
    const built = buildCustom(claim);
    setNotice(built === null ? NO_LEVEL_MESSAGE : null);
    setCustom(built);
    setRound((r) => r + 1);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waiting || text.trim() === "") return;
    setWaiting(true);
    setNotice(null);
    const result = await askAi(text);
    setWaiting(false);
    if (result.type === "level") {
      setCustom(result.custom);
      setRound((r) => r + 1);
    } else {
      setNotice(result.text);
    }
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
      <p className="hint">Type a claim or pick one. The game builds a level from it, if it can.</p>
      <form className="ask-ai" onSubmit={submit}>
        <label htmlFor="claim-text">Your claim</label>
        <textarea
          id="claim-text"
          value={text}
          maxLength={MAX_TEXT}
          rows={3}
          placeholder="If A and B are invertible, then AB = BA"
          aria-describedby="claim-note"
          onChange={(e) => setText(e.target.value)}
        />
        <p className="note-small" id="claim-note">
          {PRIVACY_NOTE}
        </p>
        <div className="ask-row">
          <span className="count" aria-live="off">
            {text.length}/{MAX_TEXT}
          </span>
          <button type="submit" className="primary" disabled={waiting || text.trim() === ""}>
            {waiting ? "Reading your claim..." : "Build a level"}
          </button>
        </div>
      </form>
      <p className="try" role="status">
        {notice}
      </p>
      <p className="or">or try an example</p>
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
    </main>
  );
}
