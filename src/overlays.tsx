import type { ReactNode } from "react";
import type { Geo } from "./CurveEditor";
import { evalF } from "./engine/curve";
import { integral } from "./engine/curveLevels";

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

export const overlays: Record<number, Overlay> = {
  4: { under: AreaShading },
};
