import {
  P_MAX,
  P_STEP,
  type SeriesState,
  absSums,
  clampP,
  partialSums,
  squareSums,
  terms,
} from "./engine/series";
import { math } from "./levels";

const N = 60; // partial sums drawn
const BARS = 24; // terms drawn as bars
const W = 180; // each of the two small pictures
const H = 200;
const WIDE = 360; // the one wide picture

/** What the pictures show. "bars" is level 8; the others compare two sums. */
export type SeriesView = "bars" | "abs" | "squares";

export type Bar = { x: number; y: number; width: number; height: number; negative: boolean };

/**
 * The first terms as bars. Size is |term| (the first term is always 1, so the
 * scale is fixed and a shrinking series looks like shrinking bars). Negative
 * terms hang below the zero line, positive ones stand on it.
 */
export function termBars(p: number, alt: boolean): Bar[] {
  const zero = alt ? 108 : 176;
  const scale = alt ? 80 : 150;
  const step = (W - 16) / BARS;
  return terms(p, alt, BARS).map((t, i) => {
    const height = Math.abs(t) * scale;
    return {
      x: 8 + i * step + step * 0.15,
      y: t < 0 ? zero : zero - height,
      width: step * 0.7,
      height,
      negative: t < 0,
    };
  });
}

/** A polyline through values on a shared scale. */
function line(values: number[], width: number, lo: number, span: number): string {
  const x = (n: number) => 8 + ((n - 1) / (N - 1)) * (width - 16);
  const y = (s: number) => H - 16 - ((s - lo) / span) * (H - 48);
  return "M" + values.map((s, i) => `${x(i + 1).toFixed(1)},${y(s).toFixed(1)}`).join("L");
}

/** Terms as bars next to the partial sums (level 8). */
function BarsAndSums({ p, alt }: SeriesState) {
  const sums = partialSums(p, alt, N);
  const lo = Math.min(0, ...sums);
  const span = Math.max(0, ...sums) - lo || 1;
  const zero = alt ? 108 : 176;
  const zeroLine = H - 16 - ((0 - lo) / span) * (H - 48);
  return (
    <div className="seriesplots">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="plot sums"
        role="img"
        aria-label={`The first ${BARS} terms as bars. This picture does not decide anything.`}
      >
        <line className="axis" x1={0} x2={W} y1={zero} y2={zero} />
        {termBars(p, alt).map((b, i) => (
          <rect
            key={i}
            className={b.negative ? "bar neg" : "bar"}
            x={b.x}
            y={b.y}
            width={b.width}
            height={b.height}
          />
        ))}
        <text className="clabel" x={8} y={18}>
          terms
        </text>
      </svg>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="plot sums"
        role="img"
        aria-label={`Partial sums of the first ${N} terms. This picture does not decide anything.`}
      >
        <line className="axis" x1={0} x2={W} y1={zeroLine} y2={zeroLine} />
        <path className="curve" d={line(sums, W, lo, span)} />
        <text className="clabel" x={8} y={18}>
          partial sums
        </text>
      </svg>
    </div>
  );
}

/**
 * Two partial-sum lines on one scale: the sums of a_n (solid) and the sums of
 * a second series (dashed, with its own label), so they differ by more than colour.
 */
function TwoSums({ p, alt, other, otherLabel }: SeriesState & { other: number[]; otherLabel: string }) {
  const sums = partialSums(p, alt, N);
  const lo = Math.min(0, ...sums, ...other);
  const span = Math.max(0, ...sums, ...other) - lo || 1;
  const zero = H - 16 - ((0 - lo) / span) * (H - 48);
  return (
    <svg
      viewBox={`0 0 ${WIDE} ${H}`}
      className="plot sums"
      role="img"
      aria-label={`Partial sums of the first ${N} terms of a\u2099 (solid) and of ${otherLabel} (dashed). This picture does not decide anything.`}
    >
      <line className="axis" x1={0} x2={WIDE} y1={zero} y2={zero} />
      <path className="curve" d={line(sums, WIDE, lo, span)} />
      <path className="curve dashed" d={line(other, WIDE, lo, span)} />
      <line className="key solid" x1={10} x2={36} y1={16} y2={16} />
      <text className="clabel" x={42} y={20}>
        {"sums of a\u2099"}
      </text>
      <line className="key dashed" x1={10} x2={36} y1={34} y2={34} />
      <text className="clabel" x={42} y={38}>
        sums of {otherLabel}
      </text>
    </svg>
  );
}

/** Slider for p, a switch for alternating signs, and the pictures for the level. */
export function SeriesEditor(props: {
  state: SeriesState;
  onChange: (s: SeriesState) => void;
  view?: SeriesView;
}) {
  const { p, alt } = props.state;
  const view = props.view ?? "bars";
  const term = alt ? String.raw`a_n=\frac{(-1)^{n+1}}{n^{p}}` : String.raw`a_n=\frac{1}{n^{p}}`;

  return (
    <div className="series">
      <p className="formula" dangerouslySetInnerHTML={{ __html: math(term) }} />
      <label className="slider">
        <span>
          p = <output>{p}</output>
        </span>
        <input
          type="range"
          min={0}
          max={P_MAX}
          step={P_STEP}
          value={p}
          aria-label="p, the power of n"
          onChange={(e) => props.onChange({ p: clampP(Number(e.target.value)), alt })}
        />
      </label>
      <label className="switch">
        <input
          type="checkbox"
          checked={alt}
          onChange={(e) => props.onChange({ p, alt: e.target.checked })}
        />
        <span>Alternating signs</span>
      </label>
      {view === "bars" && <BarsAndSums p={p} alt={alt} />}
      {view === "abs" && <TwoSums p={p} alt={alt} other={absSums(p, N)} otherLabel={"|a\u2099|"} />}
      {view === "squares" && (
        <TwoSums p={p} alt={alt} other={squareSums(p, N)} otherLabel={"a\u2099\u00B2"} />
      )}
    </div>
  );
}
