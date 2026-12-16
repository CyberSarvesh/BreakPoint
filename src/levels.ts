import katex from "katex";
import {
  type Curve,
  type LevelResult,
  checkLevel2,
  checkLevel3,
  level2Start,
  level3Start,
} from "./engine/curve";

export const math = (tex: string) => katex.renderToString(tex, { throwOnError: false });

type Base = {
  id: number;
  /** Short name for the level list. */
  name: string;
  /** The false claim as HTML (text with KaTeX maths). */
  claim: string;
  hint: string;
};

export type CurveLevel = Base & {
  kind: "curve";
  start: () => Curve;
  check: (c: Curve) => LevelResult;
  /** Show the smooth/corner switch and slope handles. */
  slopes: boolean;
};

export type Level = CurveLevel;

export const LEVELS: Level[] = [
  {
    id: 2,
    name: "Zero slope",
    kind: "curve",
    claim: `If ${math("f'(c)=0")}, then ${math("c")} is a local max or min.`,
    hint: "This claim is false. Drag the dots to break it.",
    start: level2Start,
    check: checkLevel2,
    slopes: false,
  },
  {
    id: 3,
    name: "Continuity",
    kind: "curve",
    claim: `If ${math("f")} is continuous at ${math("c")}, then ${math("f")} is differentiable at ${math("c")}.`,
    hint: "This claim is false. Make a sharp corner at c.",
    start: level3Start,
    check: checkLevel3,
    slopes: true,
  },
];

export const levelById = (id: number): Level => LEVELS.find((l) => l.id === id) ?? LEVELS[0];
