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
import {
  type SeriesState,
  checkLevel10,
  checkLevel11,
  checkLevel8,
  level10Start,
  level11Start,
  level8Start,
} from "./engine/series";
import type { SeriesView } from "./SeriesEditor";
import {
  type Mat,
  checkLevel6,
  checkLevel7,
  checkLevel9,
  level6Start,
  level7Start,
  level9Start,
} from "./engine/matrix";

export const math = (tex: string) => katex.renderToString(tex, { throwOnError: false });
const f = math("f");
const c = math("c");

/** The repair step. `options[0]` is the right fix; the screen shuffles them. */
export type Repair = {
  options: [string, string, string];
  /** The repaired theorem, as HTML. */
  repaired: string;
  /** One sentence on why the fix works. */
  reason: string;
  /** Why options 1 and 2 do not fix it, as HTML. */
  whyNot: [string, string];
};

type Base = {
  id: number;
  /** Short name for the level list. */
  name: string;
  /** The claim in one plain line, for the level list. */
  short: string;
  /** The false claim as HTML (text with KaTeX maths). */
  claim: string;
  hint: string;
  repair: Repair;
};

export type CurveLevel = Base & {
  kind: "curve";
  start: () => Curve;
  check: (c: Curve) => LevelResult;
  /** Show the smooth/corner switch and slope handles. */
  slopes: boolean;
  /** A knot to point at until the player first changes the curve. */
  nudge?: number;
  /** Draw the dashed line and label for c. On unless set to false (c does not matter on levels 4 and 5). */
  showC?: boolean;
};

export type MatrixLevel = Base & {
  kind: "matrix";
  start: () => [Mat, Mat];
  check: (A: Mat, B: Mat) => LevelResult;
  /** The last picture: what AB, A + B or A squared does to the unit square. */
  third: "product" | "sum" | "square";
};

export type SeriesLevel = Base & {
  kind: "series";
  start: () => SeriesState;
  check: (s: SeriesState) => LevelResult;
  /** Which pictures to show under the controls. Level 8 uses the default, "bars". */
  view?: SeriesView;
};

export type Level = CurveLevel | MatrixLevel | SeriesLevel;

/** The level a new player opens first. */
export const FIRST_LEVEL = 2;

export const LEVELS: Level[] = [
  {
    id: 1,
    name: "Local max",
    short: "A strict local max is the highest point",
    kind: "curve",
    claim: `If ${f} has a strict local max at ${c}, then ${math("f(c)")} is the highest value of ${f}.`,
    hint: "This claim is false. Put a point higher than c.",
    start: level1Start,
    check: checkLevel1,
    slopes: false,
    repair: {
      options: [
        `${f} is concave on the interval`,
        `${f} is differentiable on the interval`,
        `${f} is continuous on the interval`,
      ],
      repaired: `If ${f} is concave and has a strict local max at ${c}, then ${math("f(c)")} is the highest value of ${f}.`,
      reason: "A concave curve cannot climb again after it turns down, so a local peak is the top.",
      whyNot: [
        "A smooth curve can dip and then climb above its local peak.",
        "The curve is already continuous, and it can still climb higher.",
      ],
    },
  },
  {
    id: 2,
    name: "Zero slope",
    short: "If f\u2032(c) = 0, c is a local max or min",
    kind: "curve",
    claim: `If ${math("f'(c)=0")}, then ${c} is a local max or min.`,
    hint: "This claim is false. Drag the dots to break it.",
    start: level2Start,
    check: checkLevel2,
    slopes: false,
    nudge: 2, // the dot just left of c
    repair: {
      options: [
        `${math("f'")} changes sign at ${c}`,
        `${f} is differentiable on the whole interval`,
        `${math("f'")} is continuous at ${c}`,
      ],
      repaired: `If ${math("f'(c)=0")} and ${math("f'")} changes sign at ${c}, then ${c} is a local max or min.`,
      reason: "If the slope changes sign at c, the curve turns around there, so c is a peak or a valley.",
      whyNot: [
        `${math("x^3")} is differentiable everywhere, yet ${math("0")} is neither max nor min.`,
        `${math("x^3")} has a continuous derivative, yet ${math("0")} is neither max nor min.`,
      ],
    },
  },
  {
    id: 3,
    name: "Continuity",
    short: "Continuous at c means differentiable at c",
    kind: "curve",
    claim: `If ${f} is continuous at ${c}, then ${f} is differentiable at ${c}.`,
    hint: "This claim is false. Make a sharp corner at c.",
    start: level3Start,
    check: checkLevel3,
    slopes: true,
    repair: {
      options: [
        `Reverse it: differentiable at ${c} implies continuous at ${c}`,
        `${f} is continuous on the whole interval`,
        math("f(c)=0"),
      ],
      repaired: `If ${f} is differentiable at ${c}, then ${f} is continuous at ${c}.`,
      reason: "A curve with a slope at c has no gap or jump at c.",
      whyNot: [
        `${math("|x|")} is continuous everywhere and has a corner at ${math("0")}.`,
        `${math("|x|")} has ${math("f(0)=0")} and still has a corner there.`,
      ],
    },
  },
  {
    id: 4,
    name: "Zero area",
    short: "If the integral is 0, f is 0 everywhere",
    kind: "curve",
    claim: `If ${math(String.raw`\int_{-3}^{3} f(x)\,dx = 0`)}, then ${math("f(x)=0")} for every ${math("x")}.`,
    hint: "This claim is false. Make the area exactly 0, but not flat.",
    start: level4Start,
    check: checkLevel4,
    slopes: false,
    showC: false,
    repair: {
      options: [
        `${math(String.raw`f \ge 0`)} on the interval`,
        `${f} is differentiable on the interval`,
        math("f(-3)=f(3)"),
      ],
      repaired: `If ${math(String.raw`f \ge 0`)} and ${math(String.raw`\int_{-3}^{3} f(x)\,dx = 0`)}, then ${math("f(x)=0")} for every ${math("x")}.`,
      reason: "A continuous curve that is above 0 anywhere has some area, so area 0 forces it flat.",
      whyNot: [
        `${math("f(x)=x")} has integral 0 on ${math("[-3,3]")} and is not 0.`,
        `${math("x^3-9x")} is 0 at both ends, has integral 0 and is not 0.`,
      ],
    },
  },
  {
    id: 5,
    name: "Flat spot",
    short: "If f(\u22123) = f(3), then f\u2032 = 0 somewhere",
    kind: "curve",
    claim: `If ${f} is continuous and ${math("f(-3)=f(3)")}, then ${math("f'(x)=0")} for some ${math("x")} in ${math("(-3,3)")}.`,
    hint: "This claim is false. Join the ends with no flat spot.",
    start: level5Start,
    check: checkLevel5,
    slopes: true,
    showC: false,
    repair: {
      options: [
        `${f} is differentiable on ${math("(-3,3)")}`,
        `${f} is continuous on ${math("[-3,3]")}`,
        math("f(-3)=f(3)=0"),
      ],
      repaired: `If ${f} is continuous, differentiable on ${math("(-3,3)")} and ${math("f(-3)=f(3)")}, then ${math("f'(x)=0")} for some ${math("x")} in ${math("(-3,3)")}.`,
      reason: "With no corners, a curve that ends at its starting height must turn around, and the slope is 0 there.",
      whyNot: [
        `The tent ${math("3-|x|")} is continuous and its slope is never 0.`,
        `The tent ${math("3-|x|")} is 0 at both ends and its slope is never 0.`,
      ],
    },
  },
  {
    id: 6,
    name: "Zero product",
    short: "If AB = 0, then A = 0 or B = 0",
    kind: "matrix",
    claim: `If ${math("AB=0")}, then ${math("A=0")} or ${math("B=0")}.`,
    hint: "This claim is false. Make two matrices that are not 0 multiply to 0.",
    start: level6Start,
    check: checkLevel6,
    third: "product",
    repair: {
      options: [
        `${math("A")} is invertible (then ${math("B=0")})`,
        `${math("A")} and ${math("B")} are symmetric`,
        `${math("A")} is not equal to ${math("B")}`,
      ],
      repaired: `If ${math("AB=0")} and ${math("A")} is invertible, then ${math("B=0")}.`,
      reason: "Multiply AB = 0 on the left by the inverse of A, and you get B = 0.",
      whyNot: [
        `${math("\\mathrm{diag}(1,0)")} and ${math("\\mathrm{diag}(0,1)")} are symmetric and multiply to 0.`,
        `${math("\\mathrm{diag}(1,0)")} and ${math("\\mathrm{diag}(0,1)")} are different and multiply to 0.`,
      ],
    },
  },
  {
    id: 7,
    name: "Invertible sum",
    short: "If A and B are invertible, so is A + B",
    kind: "matrix",
    claim: `If ${math("A")} and ${math("B")} are invertible, then so is ${math("A+B")}.`,
    hint: "This claim is false. Make A + B flatten the square.",
    start: level7Start,
    check: checkLevel7,
    third: "sum",
    repair: {
      options: [
        `${math("A")} and ${math("B")} are symmetric positive definite`,
        `${math("A")} and ${math("B")} are symmetric`,
        `${math(String.raw`\det A > 0`)} and ${math(String.raw`\det B > 0`)}`,
      ],
      repaired: `If ${math("A")} and ${math("B")} are symmetric positive definite, then ${math("A+B")} is invertible.`,
      reason: "For every nonzero vector x, x\u1d40(A + B)x adds two positive numbers, so (A + B)x cannot be 0.",
      whyNot: [
        `${math("I")} and ${math("-I")} are symmetric, but their sum is 0.`,
        `${math("I")} and ${math("-I")} both have determinant 1, but their sum is 0.`,
      ],
    },
  },
  {
    id: 8,
    name: "Series",
    short: "If the terms go to 0, the series converges",
    kind: "series",
    claim: `If the terms ${math("a_n")} go to 0, then the series ${math(String.raw`\sum a_n`)} converges.`,
    hint: "This claim is false. Shrink the terms but keep the sum growing.",
    start: level8Start,
    check: (s) => checkLevel8(s.p, s.alt),
    repair: {
      options: [
        "Reverse it: if the series converges, the terms go to 0",
        "All the terms are positive",
        "The terms are decreasing",
      ],
      repaired: `If the series ${math(String.raw`\sum a_n`)} converges, then ${math(String.raw`a_n \to 0`)}.`,
      reason: "When the sums settle on one number, each new term is the tiny gap between two sums that are almost equal.",
      whyNot: [
        `${math("1/n")} is positive and goes to 0, but its sum grows forever.`,
        `${math("1/n")} decreases to 0, but its sum grows forever.`,
      ],
    },
  },
  {
    id: 9,
    name: "Square zero",
    short: "If A\u00B2 = 0, then A = 0",
    kind: "matrix",
    claim: `If ${math("A^2=0")}, then ${math("A=0")}.`,
    hint: "This claim is false. Find a matrix that is not 0 but squares to 0.",
    // One matrix: the second one is not shown and not used.
    start: () => [level9Start(), [0, 0, 0, 0]],
    check: (A) => checkLevel9(A),
    third: "square",
    repair: {
      options: [
        `${math("A")} is symmetric`,
        `${math(String.raw`\det A=0`)}`,
        `The trace of ${math("A")} is 0`,
      ],
      whyNot: [
        `${math(String.raw`\begin{pmatrix}0&1\\0&0\end{pmatrix}`)} has determinant 0 and is not 0, yet its square is 0.`,
        `${math(String.raw`\begin{pmatrix}0&1\\0&0\end{pmatrix}`)} has trace 0 and is not 0, yet its square is 0.`,
      ],
      repaired: `If ${math("A^2=0")} and ${math("A")} is symmetric, then ${math("A=0")}.`,
      reason:
        "For a symmetric A, the diagonal entries of A\u00B2 are sums of squares, so A\u00B2 = 0 forces every entry to be 0.",
    },
  },
  {
    id: 10,
    name: "Absolute sums",
    short: "If \u03A3a\u2099 converges, then \u03A3|a\u2099| converges",
    kind: "series",
    claim: `If the series ${math(String.raw`\sum a_n`)} converges, then the series ${math(String.raw`\sum |a_n|`)} converges.`,
    hint: "This claim is false. Make the series settle only because the signs cancel.",
    start: level10Start,
    check: (s) => checkLevel10(s.p, s.alt),
    view: "abs",
    repair: {
      options: [
        "All the terms are 0 or positive",
        "The terms go to 0",
        "The sizes of the terms decrease",
      ],
      whyNot: [
        `${math(String.raw`1-\tfrac12+\tfrac13-\cdots`)} has terms going to 0, but the sizes ${math("1/n")} add up without bound.`,
        `In ${math(String.raw`1-\tfrac12+\tfrac13-\cdots`)} the sizes decrease, yet they still add up without bound.`,
      ],
      repaired: `If every ${math("a_n")} is at least 0 and the series ${math(String.raw`\sum a_n`)} converges, then the series ${math(String.raw`\sum |a_n|`)} converges.`,
      reason: "With no negative terms, |a\u2099| is a\u2099, so the two series are the same.",
    },
  },
  {
    id: 11,
    name: "Squares",
    short: "If \u03A3a\u2099 converges, then \u03A3a\u2099\u00B2 converges",
    kind: "series",
    claim: `If the series ${math(String.raw`\sum a_n`)} converges, then the series ${math(String.raw`\sum a_n^2`)} converges.`,
    hint: "This claim is false. Make the terms shrink too slowly to square into a sum.",
    start: level11Start,
    check: (s) => checkLevel11(s.p, s.alt),
    view: "squares",
    repair: {
      options: [
        "The series converges absolutely",
        "The terms go to 0",
        "The signs of the terms alternate",
      ],
      whyNot: [
        `${math(String.raw`1-\tfrac{1}{\sqrt2}+\tfrac{1}{\sqrt3}-\cdots`)} has terms going to 0, but the squares are ${math("1/n")}, which add up without bound.`,
        `${math(String.raw`1-\tfrac{1}{\sqrt2}+\tfrac{1}{\sqrt3}-\cdots`)} alternates and converges, yet its squares add up without bound.`,
      ],
      repaired: `If the series ${math(String.raw`\sum a_n`)} converges absolutely, then the series ${math(String.raw`\sum a_n^2`)} converges.`,
      reason: "Once |a\u2099| is below 1, a\u2099\u00B2 is at most |a\u2099|, so the squares cannot add up to more.",
    },
  },
];

export const levelById = (id: number): Level =>
  LEVELS.find((l) => l.id === id) ?? LEVELS.find((l) => l.id === FIRST_LEVEL)!;
