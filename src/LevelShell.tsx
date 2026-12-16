import { type ReactNode, useEffect, useState } from "react";
import type { LevelResult } from "./engine/curve";
import { RepairPanel } from "./RepairPanel";
import type { Level } from "./levels";

function Claim({ html, broken }: { html: string; broken: boolean }) {
  if (!broken) {
    return (
      <div className="claim">
        <span dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
  }
  return (
    <div className="claim broken">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`shard s${i}`} aria-hidden={i === 0 ? undefined : true}>
          <span dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      ))}
    </div>
  );
}

/** Claim, badge, lights and Reset. The level's own editor goes in `children`. */
export function LevelShell(props: {
  level: Level;
  result: LevelResult;
  onReset: () => void;
  onMenu: () => void;
  onRepaired: () => void;
  /** Open the next level; absent on the last one. */
  onNext?: () => void;
  children: ReactNode;
}) {
  const { level, result, onReset, onMenu, onRepaired, onNext, children } = props;
  const status =
    result.lights.map((l) => `${l.label}: ${l.ok ? "yes" : "no"}`).join(". ") +
    (result.broken ? ". Claim broken!" : "");

  // Keep a polite live region in step with the lights.
  const [repaired, setRepaired] = useState(false);
  const [round, setRound] = useState(0);
  const [announce, setAnnounce] = useState("");
  useEffect(() => setAnnounce(status), [status]);

  return (
    <main>
      <header className="top">
        <button type="button" className="menu" onClick={onMenu}>
          Levels
        </button>
        <h1>BREAKPOINT</h1>
      </header>
      <Claim html={level.claim} broken={result.broken} />
      <p className={result.broken ? "badge" : "badge hidden"}>Claim broken</p>
      <p className="hint">{level.hint}</p>

      {children}

      <ul className="lights">
        {result.lights.map((l) => (
          <li key={l.id} className={l.ok ? "on" : "off"}>
            <span className="icon" aria-hidden="true">
              {l.ok ? "\u2713" : "\u2715"}
            </span>
            {l.label}
            <span className="state">{l.ok ? "yes" : "no"}</span>
          </li>
        ))}
      </ul>
      {result.note && <p className="note">{result.note}</p>}

      {(result.broken || repaired) && (
        <RepairPanel
          key={round}
          repair={level.repair}
          onNext={onNext}
          onRepaired={() => {
            setRepaired(true);
            onRepaired();
          }}
        />
      )}

      <button
        type="button"
        onClick={() => {
          onReset();
          setRepaired(false);
          setRound((r) => r + 1);
        }}
      >
        Reset
      </button>
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </main>
  );
}
