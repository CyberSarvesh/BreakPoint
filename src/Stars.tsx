/** Stars as text a screen reader says, with filled and empty shapes for the eye. */
export function Stars(props: { count: 0 | 1 | 2 | 3 }) {
  const { count } = props;
  const label = `${count} of 3 stars`;
  return (
    <span className="stars" role="img" aria-label={label} title={label}>
      <span aria-hidden="true">
        {"\u2605".repeat(count)}
        <span className="star-empty">{"\u2606".repeat(3 - count)}</span>
      </span>
    </span>
  );
}
