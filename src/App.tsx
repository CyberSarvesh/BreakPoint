import katex from "katex";
import "katex/dist/katex.min.css";
import { useEffect, useRef, useState } from "react";
import { type Curve, checkLevel2, evalF, level2Start } from "./engine/curve";
import { clampY, yFromPointer } from "./engine/drag";
import { LIMITS } from "./engine/limits";

const W = 360;
const H = 260;
const ZERO_Y = 130;
const UNIT = 40; // svg units per 1.0 of y
const X_LEFT = 30;
const X_STEP = 50;

const svgX = (x: number) => X_LEFT + (x + 3) * X_STEP;
const svgY = (y: number) => ZERO_Y - y * UNIT;

const math = (tex: string) => katex.renderToString(tex, { throwOnError: false });
const CLAIM = `If ${math("f'(c)=0")}, then ${math("c")} is a local max or min.`;

function curvePath(curve: Curve): string {
  const pts: string[] = [];
  const last = curve.x0 + curve.knots.length - 1;
  for (let x = curve.x0; x <= last + 1e-9; x += 0.05) {
    pts.push(`${svgX(x).toFixed(1)},${svgY(evalF(curve, x)).toFixed(1)}`);
  }
  return "M" + pts.join("L");
}

function Claim({ broken }: { broken: boolean }) {
  if (!broken) {
    return (
      <div className="claim">
        <span dangerouslySetInnerHTML={{ __html: CLAIM }} />
      </div>
    );
  }
  return (
    <div className="claim broken">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`shard s${i}`}
          aria-hidden={i === 0 ? undefined : true}
        >
          <span dangerouslySetInnerHTML={{ __html: CLAIM }} />
        </div>
      ))}
    </div>
  );
}

export function App() {
  const [curve, setCurve] = useState<Curve>(() => level2Start());
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);

  const result = checkLevel2(curve);
  const status =
    result.lights.map((l) => `${l.label}: ${l.ok ? "yes" : "no"}`).join(". ") +
    (result.broken ? ". Claim broken!" : "");

  // Keep a polite live region in step with the lights.
  const [announce, setAnnounce] = useState("");
  useEffect(() => setAnnounce(status), [status]);

  const setY = (i: number, y: number) =>
    setCurve((c) => ({
      ...c,
      knots: c.knots.map((k, j) => (j === i ? { ...k, y } : k)),
    }));

  const onMove = (e: React.PointerEvent, i: number) => {
    if (dragging.current !== i || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const y = ((e.clientY - rect.top) * H) / rect.height;
    setY(i, yFromPointer(y, ZERO_Y, UNIT));
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setY(i, clampY(curve.knots[i].y + d * LIMITS.step));
  };

  return (
    <main>
      <h1>BREAKPOINT</h1>
      <Claim broken={result.broken} />
      <p className={result.broken ? "badge" : "badge hidden"}>Claim broken</p>
      <p className="hint">This claim is false. Drag the dots to break it.</p>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="plot"
        role="group"
        aria-label="Curve with seven draggable points"
      >
        <line className="axis" x1={0} x2={W} y1={ZERO_Y} y2={ZERO_Y} />
        <line className="cline" x1={svgX(0)} x2={svgX(0)} y1={8} y2={H - 8} />
        <text className="clabel" x={svgX(0) + 6} y={20}>
          c = 0
        </text>
        <path className="curve" d={curvePath(curve)} />
        {curve.knots.map((k, i) => {
          const x = curve.x0 + i;
          return (
            <g
              key={i}
              className={`knot${x === 0 ? " at-c" : ""}`}
              tabIndex={0}
              role="slider"
              aria-label={`Point at x = ${x}`}
              aria-orientation="vertical"
              aria-valuemin={-LIMITS.y}
              aria-valuemax={LIMITS.y}
              aria-valuenow={k.y}
              onKeyDown={(e) => onKey(e, i)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragging.current = i;
                onMove(e, i);
              }}
              onPointerMove={(e) => onMove(e, i)}
              onPointerUp={() => (dragging.current = null)}
              onPointerCancel={() => (dragging.current = null)}
            >
              <circle className="hit" cx={svgX(x)} cy={svgY(k.y)} r={22} />
              <circle className="dot" cx={svgX(x)} cy={svgY(k.y)} r={9} />
            </g>
          );
        })}
      </svg>

      <ul className="lights">
        {result.lights.map((l) => (
          <li key={l.id} className={l.ok ? "on" : "off"}>
            <span className="icon" aria-hidden="true">
              {l.ok ? "✓" : "✕"}
            </span>
            {l.label}
            <span className="state">{l.ok ? "yes" : "no"}</span>
          </li>
        ))}
      </ul>

      <button type="button" onClick={() => setCurve(level2Start())}>
        Reset
      </button>
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </main>
  );
}
