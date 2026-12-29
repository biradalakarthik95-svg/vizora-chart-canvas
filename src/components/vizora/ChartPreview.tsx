import { useEffect, useId, useMemo, useState, type RefObject } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";

import {
  CHART_GRID,
  CHART_INK,
  chartPoints,
  formatValue,
  summarize,
  type Chart,
  type ChartType,
} from "@/lib/vizora/data";
import { cn } from "@/lib/utils";

import { TYPE_ICON } from "./AppShell";

const TYPES: Array<{ id: ChartType; label: string }> = [
  { id: "bar", label: "Bar" },
  { id: "line", label: "Line" },
  { id: "area", label: "Area" },
];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

interface BarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
}

/** Rounds the outer end of each bar, so bars below zero are rounded at the bottom. */
function RoundedBar({ x = 0, y = 0, width = 0, height = 0, fill }: BarShapeProps) {
  if (!Number.isFinite(height) || width <= 0) return null;
  const negative = height < 0;
  const top = negative ? y + height : y;
  const h = Math.abs(height);
  if (h < 0.5) return <rect x={x} y={top - 1} width={width} height={2} fill={fill} rx={1} />;
  const r = Math.min(6, width / 2, h);
  const right = x + width;
  const bottom = top + h;
  const d = negative
    ? `M${x},${top} L${right},${top} L${right},${bottom - r} Q${right},${bottom} ${right - r},${bottom} L${x + r},${bottom} Q${x},${bottom} ${x},${bottom - r} Z`
    : `M${x},${bottom} L${x},${top + r} Q${x},${top} ${x + r},${top} L${right - r},${top} Q${right},${top} ${right},${top + r} L${right},${bottom} Z`;
  return <path d={d} fill={fill} />;
}

interface TipProps {
  active?: boolean | undefined;
  label?: unknown;
  payload?: ReadonlyArray<{ value?: unknown }> | undefined;
}

export function ChartPreview({
  chart,
  hostRef,
  onTypeChange,
}: {
  chart: Chart;
  hostRef: RefObject<HTMLDivElement | null>;
  onTypeChange: (type: ChartType) => void;
}) {
  const points = useMemo(() => chartPoints(chart.rows), [chart.rows]);
  const stats = useMemo(() => summarize(points), [points]);
  const reduced = useReducedMotion();
  const gradientId = `vz-fill-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const seriesName = chart.valueLabel.trim() || "Value";
  const hasNegative = points.some((p) => p.value < 0);

  const axisWidth = useMemo(() => {
    const longest = points.reduce(
      (len, p) => Math.max(len, formatValue(p.value, chart, { compact: true }).length),
      3,
    );
    return Math.min(92, Math.max(44, longest * 7.5 + 14)) + (chart.valueLabel.trim() ? 18 : 0);
  }, [points, chart]);

  const renderTip = ({ active, label, payload }: TipProps) => {
    const value = payload?.[0]?.value;
    if (!active || typeof value !== "number") return null;
    return (
      <div className="rounded-xl border border-border bg-popover px-3.5 py-2.5 shadow-lift">
        <p className="text-xs font-medium text-muted-foreground">{String(label ?? "")}</p>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: chart.color }} />
          <span className="text-muted-foreground">{seriesName}</span>
          <span className="font-semibold tabular-nums text-foreground">{formatValue(value, chart)}</span>
        </p>
      </div>
    );
  };

  const animation = { isAnimationActive: !reduced, animationDuration: 450 } as const;

  return (
    <section aria-labelledby="preview-title" className="rounded-2xl border border-border bg-card shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live preview</p>
          <h2 id="preview-title" className="mt-1 truncate font-display text-xl font-bold tracking-tight">
            {chart.title.trim() || "Untitled chart"}
          </h2>
        </div>
        <div role="group" aria-label="Chart type" className="flex rounded-xl bg-muted p-1">
          {TYPES.map((type) => {
            const Icon = TYPE_ICON[type.id];
            const selected = chart.type === type.id;
            return (
              <button
                key={type.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onTypeChange(type.id)}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-all active:scale-[0.97]",
                  selected
                    ? "bg-primary text-primary-foreground shadow-soft"
                    : "text-muted-foreground hover:bg-card hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={hostRef} className="h-[300px] px-2 pt-4 sm:h-[380px] sm:px-4">
        {points.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
              <BarChart3 className="size-6" />
            </span>
            <p className="mt-4 font-display text-lg font-bold">Your chart will appear here</p>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Type a category and a number in the data table. The chart draws itself as you type.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={points} margin={{ top: 12, right: 16, bottom: 4, left: 4 }} accessibilityLayer>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chart.color} stopOpacity={0.34} />
                  <stop offset="100%" stopColor={chart.color} stopOpacity={0.03} />
                </linearGradient>
              </defs>
              {chart.showGrid && <CartesianGrid stroke={CHART_GRID} strokeDasharray="4 4" vertical={false} />}
              <XAxis
                dataKey="label"
                tick={{ fill: CHART_INK, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: CHART_GRID }}
                tickMargin={10}
                minTickGap={6}
                interval="preserveStartEnd"
                height={36}
              />
              <YAxis
                width={axisWidth}
                tick={{ fill: CHART_INK, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                tickFormatter={(v: number) => formatValue(v, chart, { compact: true })}
                {...(chart.valueLabel.trim()
                  ? {
                      label: {
                        value: chart.valueLabel.trim(),
                        angle: -90,
                        position: "insideLeft" as const,
                        offset: 6,
                        style: { textAnchor: "middle" as const, fill: CHART_INK, fontSize: 12, fontWeight: 500 },
                      },
                    }
                  : {})}
              />
              <Tooltip
                content={renderTip}
                cursor={
                  chart.type === "bar"
                    ? { fill: chart.color, fillOpacity: 0.07 }
                    : { stroke: CHART_INK, strokeDasharray: "3 3" }
                }
              />
              {hasNegative && <ReferenceLine y={0} stroke={CHART_INK} strokeWidth={1} />}
              {chart.type === "bar" && (
                <Bar
                  key="bar"
                  dataKey="value"
                  name={seriesName}
                  fill={chart.color}
                  maxBarSize={64}
                  shape={(props: unknown) => <RoundedBar {...(props as BarShapeProps)} />}
                  {...animation}
                />
              )}
              {chart.type === "area" && (
                <Area
                  key="area"
                  type="monotone"
                  dataKey="value"
                  name={seriesName}
                  stroke={chart.color}
                  strokeWidth={2.5}
                  fill={`url(#${gradientId})`}
                  dot={{ r: 3.5, fill: "#FFFFFF", stroke: chart.color, strokeWidth: 2 }}
                  activeDot={{ r: 5.5 }}
                  {...animation}
                />
              )}
              {chart.type === "line" && (
                <Line
                  key="line"
                  type="monotone"
                  dataKey="value"
                  name={seriesName}
                  stroke={chart.color}
                  strokeWidth={2.75}
                  dot={{ r: 4, fill: "#FFFFFF", stroke: chart.color, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                  {...animation}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-b-2xl border-t border-border bg-border sm:grid-cols-4">
        {[
          { term: "Total", value: stats ? formatValue(stats.total, chart) : "—", note: `${points.length} ${points.length === 1 ? "point" : "points"}` },
          { term: "Average", value: stats ? formatValue(stats.average, chart) : "—", note: "per category" },
          { term: "Highest", value: stats ? formatValue(stats.max.value, chart) : "—", note: stats?.max.label ?? "no data" },
          { term: "Lowest", value: stats ? formatValue(stats.min.value, chart) : "—", note: stats?.min.label ?? "no data" },
        ].map((item) => (
          <div key={item.term} className="min-w-0 bg-card px-5 py-4">
            <dt className="text-xs font-medium text-muted-foreground">{item.term}</dt>
            <dd className="mt-1 truncate font-display text-lg font-bold tabular-nums">{item.value}</dd>
            <dd className="truncate text-xs text-muted-foreground">{item.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
