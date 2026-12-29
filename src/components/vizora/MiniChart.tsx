import { chartPoints, type Chart } from "@/lib/vizora/data";

/** Small thumbnail drawn from the chart's real rows. */
export function MiniChart({ chart }: { chart: Chart }) {
  const points = chartPoints(chart.rows);
  const W = 240;
  const H = 96;
  if (points.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
        No data yet
      </div>
    );
  }
  const values = points.map((p) => p.value);
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const y = (v: number) => 8 + ((max - v) / span) * (H - 16);
  const step = W / points.length;
  const x = (i: number) => step * i + step / 2;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const zero = y(0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full" role="img" aria-label={`Preview of ${chart.title}`}>
      <line x1="0" x2={W} y1={zero} y2={zero} className="stroke-border" strokeWidth="1" />
      {chart.type === "bar" &&
        points.map((p, i) => {
          const top = Math.min(y(p.value), zero);
          const h = Math.max(Math.abs(y(p.value) - zero), 1.5);
          const w = Math.min(step * 0.62, 28);
          return <rect key={p.id} x={x(i) - w / 2} y={top} width={w} height={h} rx="2.5" fill={chart.color} />;
        })}
      {chart.type === "area" && (
        <path
          d={`${line} L${x(points.length - 1).toFixed(1)},${zero} L${x(0).toFixed(1)},${zero} Z`}
          fill={chart.color}
          opacity="0.18"
        />
      )}
      {chart.type !== "bar" && (
        <path d={line} fill="none" stroke={chart.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
