import type { ReactNode } from "react";
import type { Geo } from "./CurveEditor";
import { type Side, besideC, evalF, tangentsAtC } from "./engine/curve";
import { highestPoint, integral, slopeZeros } from "./engine/curveLevels";

/** Extra drawing for a curve level. Drawn with pointer events off. */
export type Overlay = { under?: (g: Geo) => ReactNode; over?: (g: Geo) => ReactNode };

/** The closed shape between the curve and the axis, as an SVG path. */
function areaPath(g: Geo): string {
  const { curve } = g;
  const x0 = curve.x0;
  const x1 = x0 + curve.knots.length - 1;
  const pts: string[] = [];
  for (let x = x0; x <= x1 + 1e-9; x += 0.05) pts.push(`${g.x(x).toFixed(1)},${g.y(evalF(curve, x)).toFixed(1)}`);
  return `M${g.x(x0)},${g.zeroY}L${pts.join("L")}L${g.x(x1)},${g.zeroY}Z`;
}

const MINUS = "\u2212";

/** Text for the live integral. Exactly 0 is written as 0. */
export function integralText(v: number): string {
  return v === 0 ? "0" : v.toFixed(2).replace("-", MINUS);
}

/**
 * Level 4: area above the axis is tiled with "+" and area below with a minus
 * sign, so the two are told apart without colour. The integral is the
 * engine's number.
 */
function AreaShading(g: Geo) {
  const value = integral(g.curve);
  return (
    <g className="overlay" aria-hidden="true">
      <defs>
        <clipPath id="clip-above">
          <rect x={0} y={0} width={g.width} height={g.zeroY} />
        </clipPath>
        <clipPath id="clip-below">
          <rect x={0} y={g.zeroY} width={g.width} height={g.height - g.zeroY} />
        </clipPath>
        <pattern id="pat-plus" width={16} height={16} patternUnits="userSpaceOnUse">
          <rect width={16} height={16} className="tint-pos" />
          <text x={8} y={12} textAnchor="middle" className="mark-pos">
            +
          </text>
        </pattern>
        <pattern id="pat-minus" width={16} height={16} patternUnits="userSpaceOnUse">
          <rect width={16} height={16} className="tint-neg" />
          <text x={8} y={12} textAnchor="middle" className="mark-neg">
            {MINUS}
          </text>
        </pattern>
      </defs>
      <path d={areaPath(g)} clipPath="url(#clip-above)" fill="url(#pat-plus)" />
      <path d={areaPath(g)} clipPath="url(#clip-below)" fill="url(#pat-minus)" />
      <rect x={g.width / 2 - 62} y={g.height - 30} width={124} height={24} rx={8} className="ibox" />
      <text x={g.width / 2} y={g.height - 13} textAnchor="middle" className="ivalue">
        {`\u222B f = ${integralText(value)}`}
      </text>
    </g>
  );
}

/**
 * Level 5: a ring and a flat tick on the curve wherever f' = 0, a bar over a
 * flat stretch, and a line of words that says how many there are.
 */
function ZeroMarks(g: Geo) {
  const zeros = slopeZeros(g.curve);
  const n = zeros.length;
  const words = n === 0 ? "f\u2032 is never 0" : n === 1 ? "f\u2032 = 0 at the ring" : "f\u2032 = 0 at the rings";
  return (
    <g className="overlay" aria-hidden="true">
      {zeros.map((z) => {
        const y = g.y(evalF(g.curve, z.from));
        return z.from === z.to ? (
          <g key={z.from} className="zero-ring">
            <line x1={g.x(z.from) - 22} x2={g.x(z.from) + 22} y1={y} y2={y} className="zero-tick" />
            <circle cx={g.x(z.from)} cy={y} r={13} className="zero-circle" />
          </g>
        ) : (
          <line key={z.from} x1={g.x(z.from)} x2={g.x(z.to)} y1={y} y2={y} className="zero-flat" />
        );
      })}
      <rect x={8} y={g.height - 30} width={150} height={24} rx={8} className="ibox" />
      <text x={16} y={g.height - 13} className="ivalue">
        {words}
      </text>
    </g>
  );
}

/** Level 1: a dashed line at the top of the curve and an arrow pointing to the highest point. */
function HighestMark(g: Geo) {
  const p = highestPoint(g.curve);
  const px = g.x(p.x);
  const py = g.y(p.y);
  const above = py >= 40; // near the top edge, put the label under the point instead
  const tx = Math.min(g.width - 34, Math.max(34, px));
  const tri = above ? `M${px},${py - 14} l-7,-11 h14 z` : `M${px},${py + 14} l-7,11 h14 z`;
  return (
    <g className="overlay" aria-hidden="true">
      <line className="high-line" x1={0} x2={g.width} y1={py} y2={py} />
      <path className="high-arrow" d={tri} />
      <text className="high-text" x={tx} y={above ? py - 32 : py + 42} textAnchor="middle">
        highest
      </text>
    </g>
  );
}

/** Words for how f compares with f(c) just beside c. Symbols too, so it is not colour alone. */
export function sideWords(s: Side): string {
  return s === 1 ? "\u25B2 above" : s === -1 ? "\u25BC below" : "= equal";
}

/**
 * Level 2: is f above or below f(c) just left and just right of c? The claim
 * breaks when one side is below and the other above.
 */
function BesideMarks(g: Geo) {
  const { left, right } = besideC(g.curve);
  return (
    <g className="overlay" aria-hidden="true">
      <rect x={8} y={g.height - 30} width={110} height={24} rx={8} className="ibox" />
      <text x={16} y={g.height - 13} className="ivalue">
        {`left ${sideWords(left)}`}
      </text>
      <rect x={g.width - 118} y={g.height - 30} width={110} height={24} rx={8} className="ibox" />
      <text x={g.width - 110} y={g.height - 13} className="ivalue">
        {`right ${sideWords(right)}`}
      </text>
    </g>
  );
}

const TANGENT_LEN = 1.4; // curve units each side of c

const slopeWords = (side: string, m: number) => `${side} slope ${m < 0 ? MINUS : ""}${Math.abs(m)}`;

/**
 * Level 3: the tangent on each side of c. The left one is dashed and the right
 * one is solid, and the two slopes are written out, so a corner can be told
 * from a smooth point without colour.
 */
function TangentLines(g: Geo) {
  const t = tangentsAtC(g.curve);
  const cx = g.x(0);
  const cy = g.y(t.y);
  const reach = TANGENT_LEN * (g.x(1) - g.x(0));
  const unit = g.y(0) - g.y(1); // plot units per 1.0 of y
  return (
    <g className="overlay" aria-hidden="true">
      <line className="tan-left" x1={cx - reach} y1={cy + t.left * TANGENT_LEN * unit} x2={cx} y2={cy} />
      <line className="tan-right" x1={cx} y1={cy} x2={cx + reach} y2={cy - t.right * TANGENT_LEN * unit} />
      <rect x={8} y={g.height - 30} width={118} height={24} rx={8} className="ibox" />
      <text x={16} y={g.height - 13} className="ivalue">
        {slopeWords("left", t.left)}
      </text>
      <rect x={g.width - 126} y={g.height - 30} width={118} height={24} rx={8} className="ibox" />
      <text x={g.width - 118} y={g.height - 13} className="ivalue">
        {slopeWords("right", t.right)}
      </text>
    </g>
  );
}

export const overlays: Record<number, Overlay> = {
  2: { over: BesideMarks },
  3: { over: TangentLines },
  1: { over: HighestMark },
  4: { under: AreaShading },
  5: { over: ZeroMarks },
};
