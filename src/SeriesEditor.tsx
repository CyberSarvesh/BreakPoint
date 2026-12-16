import { P_MAX, P_STEP, type SeriesState, clampP, partialSums } from "./engine/series";
import { math } from "./levels";

const N = 60;
const W = 360;
const H = 200;

/** Slider for p, a switch for alternating signs, and the partial sums as a picture. */
export function SeriesEditor(props: { state: SeriesState; onChange: (s: SeriesState) => void }) {
  const { p, alt } = props.state;
  const sums = partialSums(p, alt, N);
  const lo = Math.min(0, ...sums);
  const hi = Math.max(0, ...sums);
  const span = hi - lo || 1;
  const x = (n: number) => 16 + ((n - 1) / (N - 1)) * (W - 32);
  const y = (s: number) => H - 16 - ((s - lo) / span) * (H - 32);
  const path = "M" + sums.map((s, i) => `${x(i + 1).toFixed(1)},${y(s).toFixed(1)}`).join("L");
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
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="plot sums"
        role="img"
        aria-label={`Partial sums of the first ${N} terms. This picture does not decide anything.`}
      >
        <line className="axis" x1={0} x2={W} y1={y(0)} y2={y(0)} />
        <path className="curve" d={path} />
        <text className="clabel" x={16} y={16}>
          partial sums, n = 1 to {N}
        </text>
      </svg>
    </div>
  );
}
