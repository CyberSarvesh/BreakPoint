import { type ReactNode, useRef, useState } from "react";
import { type Curve, cIndex, evalF } from "./engine/curve";
import { clampSlope, clampY, slopeFromPointer, yFromPointer } from "./engine/drag";
import { sameCurve, setHeight, setMode, setSlope } from "./engine/edit";
import { LIMITS } from "./engine/limits";

const W = 360;
const H = 260;
const ZERO_Y = 130;
const UNIT = 40; // svg units per 1.0 of y
const X_LEFT = 30;
const X_STEP = 50;
const HANDLE_DX = 30; // svg units from a knot to its slope handle
// Touch targets. At a 360 px screen the plot is about 313 px for 360 units, so
// a unit is 0.87 px: a radius of 26 gives a 45 px knot target (neighbours overlap
// by 2 units). Handles share the gap between knots, so their target is smaller
// (about 31 px); they sit on top of the knots.
const KNOT_HIT = 26;
const HANDLE_HIT = 18;

const svgX = (x: number) => X_LEFT + (x + 3) * X_STEP;
const svgY = (y: number) => ZERO_Y - y * UNIT;

function curvePath(curve: Curve): string {
  const pts: string[] = [];
  const last = curve.x0 + curve.knots.length - 1;
  for (let x = curve.x0; x <= last + 1e-9; x += 0.05) {
    pts.push(`${svgX(x).toFixed(1)},${svgY(evalF(curve, x)).toFixed(1)}`);
  }
  return "M" + pts.join("L");
}

/** What a level's extra drawing needs to place things on the plot. */
export type Geo = {
  curve: Curve;
  /** Plot x of a curve x, and plot y of a curve y. */
  x: (x: number) => number;
  y: (y: number) => number;
  width: number;
  height: number;
  zeroY: number;
  /** The curve's path, for reuse. */
  path: (c: Curve) => string;
};

/** Pulse ring and up/down arrows around a dot: "drag me". */
function Nudge({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="nudge overlay" aria-hidden="true">
      <circle className="pulse" cx={cx} cy={cy} r={16} />
      <path d={`M${cx},${cy - 34} l-7,10 h14 z`} />
      <path d={`M${cx},${cy + 34} l-7,-10 h14 z`} />
    </g>
  );
}

type Drag = { kind: "knot"; i: number } | { kind: "handle"; i: number; side: "left" | "right" };

const arrow = (key: string) =>
  key === "ArrowUp" || key === "ArrowRight" ? 1 : key === "ArrowDown" || key === "ArrowLeft" ? -1 : 0;

/**
 * Knots drag up and down. With `slopes`, the selected knot also shows slope
 * handles and a smooth/corner switch.
 */
export function CurveEditor(props: {
  curve: Curve;
  onChange: (c: Curve) => void;
  slopes?: boolean;
  /** Index of a knot to point at (pulse and arrows) until the player first changes the curve. */
  nudge?: number;
  /** The starting curve: drawn faintly once the player has changed the curve. */
  ghost?: Curve;
  /** Extra drawing under the curve (shading) and over it (marks). */
  under?: (g: Geo) => ReactNode;
  over?: (g: Geo) => ReactNode;
}) {
  const { curve, slopes = false, nudge, ghost, under, over } = props;
  const [touched, setTouched] = useState(false);
  const onChange = (c: Curve) => {
    setTouched(true);
    props.onChange(c);
  };
  const geo: Geo = {
    curve,
    x: (x) => svgX(x),
    y: (y) => svgY(y),
    width: W,
    height: H,
    zeroY: ZERO_Y,
    path: curvePath,
  };
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [selected, setSelected] = useState(() => cIndex(curve));
  const last = curve.knots.length - 1;

  const pointerSvgY = (e: React.PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return ((e.clientY - rect.top) * H) / rect.height;
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !svgRef.current) return;
    const py = pointerSvgY(e);
    if (d.kind === "knot") {
      onChange(setHeight(curve, d.i, yFromPointer(py, ZERO_Y, UNIT)));
    } else {
      const dyUp = (svgY(curve.knots[d.i].y) - py) / UNIT;
      const dx = (d.side === "right" ? HANDLE_DX : -HANDLE_DX) / X_STEP;
      onChange(setSlope(curve, d.i, d.side, slopeFromPointer(dyUp, dx)));
    }
  };

  const start = (e: React.PointerEvent<SVGGElement>, d: Drag) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = d;
    if (d.kind === "knot") setSelected(d.i);
    onMove(e);
  };
  const stop = () => (drag.current = null);

  const onKnotKey = (e: React.KeyboardEvent, i: number) => {
    const d = arrow(e.key);
    if (!d) return;
    e.preventDefault();
    onChange(setHeight(curve, i, clampY(curve.knots[i].y + d * LIMITS.step)));
  };

  const onHandleKey = (e: React.KeyboardEvent, i: number, side: "left" | "right") => {
    const d = arrow(e.key);
    if (!d) return;
    e.preventDefault();
    const k = curve.knots[i];
    const now = side === "left" ? k.leftSlope : k.rightSlope;
    onChange(setSlope(curve, i, side, clampSlope(now + d * LIMITS.step)));
  };

  const sel = curve.knots[selected];
  const canCorner = selected > 0 && selected < last;

  return (
    <>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="plot"
        role="group"
        aria-label="Curve with seven draggable points"
      >
        <line className="axis" x1={0} x2={W} y1={ZERO_Y} y2={ZERO_Y} />
        <line className="cline" x1={svgX(0)} x2={svgX(0)} y1={8} y2={H - 8} />
        <text className="clabel" x={svgX(0) + 6} y={H - 14}>
          c = 0
        </text>
        {ghost && !sameCurve(ghost, curve) && <path className="ghost" d={curvePath(ghost)} />}
        {under?.(geo)}
        <path className="curve" d={curvePath(curve)} />
        {over?.(geo)}
        {nudge !== undefined && !touched && <Nudge cx={svgX(curve.x0 + nudge)} cy={svgY(curve.knots[nudge].y)} />}
        {curve.knots.map((k, i) => {
          const x = curve.x0 + i;
          return (
            <g
              key={i}
              className={`knot${x === 0 ? " at-c" : ""}${slopes && i === selected ? " selected" : ""}`}
              tabIndex={0}
              role="slider"
              aria-label={`Point at x = ${x}`}
              aria-orientation="vertical"
              aria-valuemin={-LIMITS.y}
              aria-valuemax={LIMITS.y}
              aria-valuenow={k.y}
              onFocus={() => setSelected(i)}
              onKeyDown={(e) => onKnotKey(e, i)}
              onPointerDown={(e) => start(e, { kind: "knot", i })}
              onPointerMove={onMove}
              onPointerUp={stop}
              onPointerCancel={stop}
            >
              <circle className="hit" cx={svgX(x)} cy={svgY(k.y)} r={KNOT_HIT} />
              <circle className="dot" cx={svgX(x)} cy={svgY(k.y)} r={9} />
            </g>
          );
        })}
        {slopes &&
          (["left", "right"] as const).map((side) => {
            if ((side === "left" && selected === 0) || (side === "right" && selected === last)) {
              return null;
            }
            const m = side === "left" ? sel.leftSlope : sel.rightSlope;
            const hx = svgX(curve.x0 + selected) + (side === "right" ? HANDLE_DX : -HANDLE_DX);
            // Kept inside the plot so a steep slope can still be grabbed.
            const rawY = svgY(sel.y) - m * (HANDLE_DX / X_STEP) * UNIT;
            const hy = Math.min(H - 8, Math.max(8, rawY));
            return (
              <g
                key={side}
                className="handle"
                tabIndex={0}
                role="slider"
                aria-label={`${side === "left" ? "Left" : "Right"} slope at x = ${curve.x0 + selected}`}
                aria-orientation="vertical"
                aria-valuemin={-LIMITS.slope}
                aria-valuemax={LIMITS.slope}
                aria-valuenow={m}
                onKeyDown={(e) => onHandleKey(e, selected, side)}
                onPointerDown={(e) => start(e, { kind: "handle", i: selected, side })}
                onPointerMove={onMove}
                onPointerUp={stop}
                onPointerCancel={stop}
              >
                <line
                  className="stem"
                  x1={svgX(curve.x0 + selected)}
                  y1={svgY(sel.y)}
                  x2={hx}
                  y2={hy}
                />
                <circle className="hit" cx={hx} cy={hy} r={HANDLE_HIT} />
                <rect
                  className="hdot"
                  x={hx - 6}
                  y={hy - 6}
                  width={12}
                  height={12}
                  transform={`rotate(45 ${hx} ${hy})`}
                />
              </g>
            );
          })}
      </svg>
      {slopes && (
        <div className="modes" role="group" aria-label="Shape of the selected point">
          <span className="modes-label">
            Point at x = {curve.x0 + selected}
          </span>
          {(["smooth", "corner"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={sel.mode === m}
              disabled={!canCorner}
              onClick={() => onChange(setMode(curve, selected, m))}
            >
              {m === "smooth" ? "Smooth" : "Corner"}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
