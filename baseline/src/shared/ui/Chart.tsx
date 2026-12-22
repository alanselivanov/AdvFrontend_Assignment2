export function Sparkline({
  values,

  color = "#16a68a",

  height = 60,
}: {
  values: number[];

  color?: string;

  height?: number;
}) {
  const max = Math.max(...values, 1);

  const points = values

    .map(
      (v, i) =>
        `${(i * 300) / Math.max(values.length - 1, 1)},${height - 6 - (v / max) * (height - 12)}`,
    )

    .join(" ");

  return (
    <svg
      viewBox={`0 0 300 ${height}`}

      role="img"

      aria-label="Connection activity over time"

      preserveAspectRatio="none"
    >
      <polyline
        points={points}

        fill="none"

        stroke={color}

        strokeWidth="2.5"

        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}
