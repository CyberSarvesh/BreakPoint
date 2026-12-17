import { type ReactNode, useEffect, useRef, useState } from "react";
import type { LevelResult } from "./engine/curve";
import { RepairPanel } from "./RepairPanel";
import type { Repair } from "./levels";

/**
 * Every claim reads "assume these, then that". The last light is the
 * conclusion; the others are what we assume. "Then: no" is the win.
 */
export const lightRole = (index: number, count: number): "Assume" | "Then" =>
  index === count - 1 ? "Then" : "Assume";

/** How long the lights must stay the same before a screen reader hears them. */
export const ANNOUNCE_DELAY_MS = 300;

/** How many pieces the claim breaks into. Their shapes are in styles.css. */
export const PIECES = 6;

/**
 * The claim. When broken it is drawn as flying pieces (hidden from screen
 * readers) plus one whole, struck-through copy that fades in as they fall.
 */
export function Claim({ html, broken }: { html: string; broken: boolean }) {
  if (!broken) {
    return (
      <div className="claim">
        <span dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
  }
  return (
    <div className="claim broken">
      {Array.from({ length: PIECES }, (_, i) => (
        <div key={i} className={`shard p${i}`} aria-hidden="true">
          <span dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      ))}
      <div className="settled">
        <span dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

/** Claim, badge, lights and Reset. The level's own editor goes in `children`. */
export function LevelShell(props: {
  /** `repair` is left out for a custom claim, which has no repair step. */
  level: { claim: string; hint: string; repair?: Repair };
  result: LevelResult;
  onReset: () => void;
  onMenu: () => void;
  onRepaired?: (wrongPicks: number) => void;
  /** Open the next level; absent on the last one. */
  onNext?: () => void;
  /** Move keyboard focus here when the screen opens (not on first load). */
  focusOnMount?: boolean;
  children: ReactNode;
}) {
  const { level, result, onReset, onMenu, onRepaired, onNext, focusOnMount, children } = props;
  const status =
    result.lights
      .map((l, i) => `${lightRole(i, result.lights.length)}: ${l.label}: ${l.ok ? "yes" : "no"}`)
      .join(". ") +
    (result.broken ? ". Claim broken!" : "");

  const [repaired, setRepaired] = useState(false);
  const [round, setRound] = useState(0);

  // The live region follows the lights, but only once they have settled for a
  // moment, so a drag that crosses a threshold announces once, not per step.
  const [announce, setAnnounce] = useState(status);
  useEffect(() => {
    const t = setTimeout(() => setAnnounce(status), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(t);
  }, [status]);

  // After the player opens this screen, put keyboard focus at its top.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focusOnMount) mainRef.current?.focus();
  }, [focusOnMount]);

  return (
    <main ref={mainRef} tabIndex={-1} className="level">
      <header className="top">
        <button type="button" className="menu" onClick={onMenu}>
          Levels
        </button>
        <h1>BREAKPOINT</h1>
      </header>
      <Claim html={level.claim} broken={result.broken} />
      <p className={result.broken ? "badge" : "badge hidden"}>Claim broken</p>
      <p className="hint">{level.hint}</p>

      <div className="stage">{children}</div>

      <div className="side">
        <ul className="lights">
          {result.lights.map((l, i) => (
            <li key={l.id} className={l.ok ? "on" : "off"}>
              <span className="icon" aria-hidden="true">
                {l.ok ? "\u2713" : "\u2715"}
              </span>
              <span className="role">{lightRole(i, result.lights.length)}</span>
              {l.label}
              <span className="state">{l.ok ? "yes" : "no"}</span>
            </li>
          ))}
        </ul>
        {result.note && <p className="note">{result.note}</p>}

        {level.repair && (result.broken || repaired) && (
          <RepairPanel
            key={round}
            repair={level.repair}
            onNext={onNext}
            onRepaired={(wrongPicks) => {
              setRepaired(true);
              onRepaired?.(wrongPicks);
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
      </div>
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </main>
  );
}