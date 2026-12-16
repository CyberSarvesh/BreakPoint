import katex from "katex";
import {
  type Curve,
  type LevelResult,
  checkLevel2,
  checkLevel3,
  level2Start,
  level3Start,
} from "./engine/curve";
import {
  checkLevel1,
  checkLevel4,
  checkLevel5,
  level1Start,
  level4Start,
  level5Start,
} from "./engine/curveLevels";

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

/** The level a new player opens first. */
export const FIRST_LEVEL = 2;

export const LEVELS: Level[] = [
  {
    id: 1,
    name: "Local max",
    kind: "curve",
    claim: `If ${math("f")} has a strict local max at ${math("c")}, then ${math("f(c)")} is the highest value of ${math("f")}.`,
    hint: "This claim is false. Put a point higher than c.",
    start: level1Start,
    check: checkLevel1,
    slopes: false,
  },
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
  {
    id: 4,
    name: "Zero area",
    kind: "curve",
    claim: `If ${math(String.raw`\int_{-3}^{3} f(x)\,dx = 0`)}, then ${math("f(x)=0")} for every ${math("x")}.`,
    hint: "This claim is false. Make the area exactly 0, but not flat.",
    start: level4Start,
    check: checkLevel4,
    slopes: false,
  },
  {
    id: 5,
    name: "Flat spot",
    kind: "curve",
    claim: `If ${math("f")} is continuous and ${math("f(-3)=f(3)")}, then ${math("f'(x)=0")} for some ${math("x")} in ${math("(-3,3)")}.`,
    hint: "This claim is false. Join the ends with no flat spot.",
    start: level5Start,
    check: checkLevel5,
    slopes: true,
  },
];

export const levelById = (id: number): Level =>
  LEVELS.find((l) => l.id === id) ?? LEVELS.find((l) => l.id === FIRST_LEVEL)!;
