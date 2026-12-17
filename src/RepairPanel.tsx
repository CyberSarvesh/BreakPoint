import { useEffect, useRef, useState } from "react";
import type { Repair } from "./levels";
import { whenReleased } from "./release";
import { shuffled } from "./repair";
import { scoreFor, starsFor } from "./score";
import { Stars } from "./Stars";

/** "+75 points" and the stars, for the repair just made. Read out by screen readers. */
export function ScoreLine({ wrongPicks }: { wrongPicks: number }) {
  const points = scoreFor(wrongPicks);
  return (
    <p className="score-line" role="status">
      <b>+{points} points</b> <Stars count={starsFor(points)} />
    </p>
  );
}

/** "Repair the theorem": pick the missing condition from three options. */
export function RepairPanel(props: {
  repair: Repair;
  /** Called with the number of wrong picks before the right one. */
  onRepaired: (wrongPicks: number) => void;
  onNext?: () => void;
  /** Show the points for this repair. Off where a repair gives no points. */
  showScore?: boolean;
}) {
  const { repair, onRepaired, onNext, showScore = true } = props;
  // Option 0 is the right one; shuffle once so it moves around.
  const [order] = useState(() => shuffled([0, 1, 2]));
  const [wrong, setWrong] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => whenReleased(() => ref.current?.scrollIntoView?.({ block: "nearest" })), []);

  // When the buttons are replaced by the result, keep keyboard focus with it.
  useEffect(() => {
    if (done) ref.current?.focus();
  }, [done]);

  const pick = (i: number) => {
    if (wrong.includes(i)) return;
    if (i === 0) {
      setDone(true);
      onRepaired(wrong.length);
    } else {
      setWrong((w) => (w.includes(i) ? w : [...w, i]));
    }
  };

  if (done) {
    return (
      <section className="repair" ref={ref} tabIndex={-1} role="region" aria-label="Repaired theorem">
        <h2>Repaired theorem</h2>
        {showScore && <ScoreLine wrongPicks={wrong.length} />}
        <p className="repaired" dangerouslySetInnerHTML={{ __html: repair.repaired }} />
        <p className="reason">{repair.reason}</p>
        {onNext && (
          <button type="button" className="primary" onClick={onNext}>
            Next level
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="repair" ref={ref} tabIndex={-1} role="region" aria-label="Repair the theorem">
      <h2>Repair the theorem</h2>
      <p className="ask">Which fix makes it true?</p>
      <div className="options">
        {order.map((i) => (
          <div key={i} className="choice">
            <button
              type="button"
              className="option"
              aria-disabled={wrong.includes(i)}
              aria-describedby={wrong.includes(i) ? `why-${i}` : undefined}
              onClick={() => pick(i)}
              dangerouslySetInnerHTML={{ __html: repair.options[i] }}
            />
            {wrong.includes(i) && (
              <p className="why" id={`why-${i}`}>
                <b>Why not: </b>
                <span dangerouslySetInnerHTML={{ __html: repair.whyNot[i - 1] }} />
              </p>
            )}
          </div>
        ))}
      </div>
      {wrong.length > 0 && (
        <p className="try" role="status">
          That does not fix it. Try another.
        </p>
      )}
    </section>
  );
}
