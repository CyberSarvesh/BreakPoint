import { useEffect, useRef, useState } from "react";
import { TWEEN_MS, easeOut, mixMat, prefersReducedMotion, sameMat } from "./motion";
import { ENTRY_MAX, type Mat, add, det, mul, setEntry, squareExtent, squareImage } from "./engine/matrix";

const NAMES = ["row 1, column 1", "row 1, column 2", "row 2, column 1", "row 2, column 2"];

function MatrixInput(props: { name: string; m: Mat; onChange: (m: Mat) => void }) {
  const { name, m, onChange } = props;
  return (
    <div className="matrix" role="group" aria-label={`Matrix ${name}`}>
      <div className="mname">{name}</div>
      <div className="mgrid">
        {m.map((v, i) => (
          <div className="cell" key={i}>
            <button
              type="button"
              aria-label={`Lower ${name} ${NAMES[i]}`}
              disabled={v <= -ENTRY_MAX}
              onClick={() => onChange(setEntry(m, i, v - 1))}
            >
              {"\u2212"}
            </button>
            <output aria-label={`${name} ${NAMES[i]}`}>{v}</output>
            <button
              type="button"
              aria-label={`Raise ${name} ${NAMES[i]}`}
              disabled={v >= ENTRY_MAX}
              onClick={() => onChange(setEntry(m, i, v + 1))}
            >
              +
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The matrix to draw: it glides from the shape on screen to the target, unless
 * the player asked for less motion. What is drawn on screen is only a picture.
 */
function useTween(target: Mat): Mat {
  const [shown, setShown] = useState<Mat>(target);
  const now = useRef<Mat>(target);
  // The array is new every render, so its values stand in as the dependency.
  const key = target.join(",");
  useEffect(() => {
    if (prefersReducedMotion() || sameMat(now.current, target)) {
      now.current = target;
      setShown(target);
      return;
    }
    const from = now.current;
    const start = performance.now();
    let raf = 0;
    const tick = (time: number) => {
      const t = Math.min(1, (time - start) / TWEEN_MS);
      now.current = t >= 1 ? target : mixMat(from, target, easeOut(t));
      setShown(now.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key]);
  return shown;
}

/** What a matrix does to the unit square, drawn as a shape. */
function Square(props: { label: string; m: Mat }) {
  const { label, m } = props;
  const shown = useTween(m);
  const pts = squareImage(shown)
    .map(([x, y]) => `${x},${y}`)
    .join(" ");
  const d = det(m);
  const R = squareExtent(shown); // zooms out so the whole shape shows
  const pad = R / 5;
  return (
    <figure className="square">
      <svg
        viewBox={`${-R - pad} ${-R - pad} ${2 * (R + pad)} ${2 * (R + pad)}`}
        role="img"
        aria-label={`${label} turns the unit square into a shape with area ${Math.abs(d)}`}
      >
        <g transform="scale(1,-1)">
          <line className="axis" x1={-R} x2={R} y1={0} y2={0} vectorEffect="non-scaling-stroke" />
          <line className="axis" x1={0} x2={0} y1={-R} y2={R} vectorEffect="non-scaling-stroke" />
          <rect className="unit" x={0} y={0} width={1} height={1} />
          <polygon className="image" points={pts} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <figcaption>
        <b>{label}</b>
        <span className={d === 0 ? "flat" : ""}>{d === 0 ? "flat (det 0)" : `det ${d}`}</span>
      </figcaption>
    </figure>
  );
}

/** Two matrices with + and - buttons, and what each does to the unit square. */
export function MatrixEditor(props: {
  A: Mat;
  B: Mat;
  /** "square" is a level with one matrix: A, and A squared. */
  third: "product" | "sum" | "square";
  onChange: (A: Mat, B: Mat) => void;
}) {
  const { A, B, third, onChange } = props;
  const single = third === "square";
  return (
    <div className="matrices">
      <div className="inputs">
        <MatrixInput name="A" m={A} onChange={(m) => onChange(m, B)} />
        {!single && <MatrixInput name="B" m={B} onChange={(m) => onChange(A, m)} />}
      </div>
      <div className={single ? "squares two" : "squares"}>
        <Square label="A" m={A} />
        {!single && <Square label="B" m={B} />}
        {third === "product" && <Square label="AB" m={mul(A, B)} />}
        {third === "sum" && <Square label="A + B" m={add(A, B)} />}
        {single && <Square label={"A\u00B2"} m={mul(A, A)} />}
      </div>
    </div>
  );
}
