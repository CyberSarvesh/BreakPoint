import { P_MAX, P_STEP, type SeriesState, clampP, partialSums, terms } from "./engine/series";
import { math } from "./levels";

const N = 60; // partial sums drawn
const BARS = 24; // terms drawn as bars
const W = 180; // each of the two pictures
const H = 200;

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

/** Slider for p, a switch for alternating signs, the terms as bars and the partial sums as a line. */
export function SeriesEditor(props: { state: SeriesState; onChange: (s: SeriesState) => void }) {
  const { p, alt } = props.state;
  const sums = partialSums(p, alt, N);
  const lo = Math.min(0, ...sums);
  const hi = Math.max(0, ...sums);
  const span = hi - lo || 1;
  const x = (n: number) => 8 + ((n - 1) / (N - 1)) * (W - 16);
  const y = (s: number) => H - 16 - ((s - lo) / span) * (H - 48);
  const path = "M" + sums.map((s, i) => `${x(i + 1).toFixed(1)},${y(s).toFixed(1)}`).join("L");
  const term = alt ? String.raw`a_n=\frac{(-1)^{n+1}}{n^{p}}` : String.raw`a_n=\frac{1}{n^{p}}`;
  const zero = alt ? 108 : 176;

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
          <line className="axis" x1={0} x2={W} y1={y(0)} y2={y(0)} />
          <path className="curve" d={path} />
          <text className="clabel" x={8} y={18}>
            partial sums
          </text>
        </svg>
      </div>
    </div>
  );
}
