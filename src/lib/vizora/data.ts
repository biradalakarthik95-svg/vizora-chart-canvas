export type ChartType = "bar" | "line" | "area";
export type ValueFormat = "number" | "currency" | "percent";

export interface Row {
  id: string;
  label: string;
  value: string;
}

export interface Chart {
  id: string;
  title: string;
  type: ChartType;
  valueLabel: string;
  color: string;
  showGrid: boolean;
  format: ValueFormat;
  currency: string;
  rows: Row[];
  updatedAt: number;
}

export interface Profile {
  name: string;
  role: string;
  workspace: string;
  currency: string;
}

export interface Point {
  id: string;
  label: string;
  value: number;
}

export const DEFAULT_COLOR = "#5145CB";
/** Concrete neutrals used inside the chart so exported SVG files open correctly everywhere. */
export const CHART_INK = "#6B6F8A";
export const CHART_GRID = "#E4E4EE";
export const CHART_TEXT = "#20223A";

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyRows(count = 3): Row[] {
  return Array.from({ length: count }, () => ({ id: newId(), label: "", value: "" }));
}

export function newChart(currency: string, title = "Untitled chart"): Chart {
  return {
    id: newId(),
    title,
    type: "bar",
    valueLabel: "",
    color: DEFAULT_COLOR,
    showGrid: true,
    format: "number",
    currency,
    rows: emptyRows(),
    updatedAt: Date.now(),
  };
}

export type ParsedValue = { ok: true; value: number } | { ok: false; reason: "empty" | "invalid" };

/** Accepts whole numbers, decimals, negatives and thousands separators such as 1,250.5. */
export function parseValue(raw: string): ParsedValue {
  const text = raw.trim();
  if (text === "") return { ok: false, reason: "empty" };
  const cleaned = text.replace(/[,\s]/g, "");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { ok: false, reason: "invalid" };
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { ok: false, reason: "invalid" };
  return { ok: true, value };
}

export interface RowIssues {
  label?: string;
  value?: string;
}

/** A completely blank row is not an error; it is simply left out of the chart. */
export function rowIssues(row: Row): RowIssues {
  const issues: RowIssues = {};
  const hasLabel = row.label.trim() !== "";
  const parsed = parseValue(row.value);
  if (!hasLabel && !parsed.ok && parsed.reason === "empty") return issues;
  if (!hasLabel) issues.label = "Add a category name.";
  if (!parsed.ok) {
    issues.value =
      parsed.reason === "empty"
        ? "Enter a number."
        : "That is not a number. Use digits only, like 1250 or -3.5.";
  }
  return issues;
}

/** Only complete, valid rows reach the chart. */
export function chartPoints(rows: Row[]): Point[] {
  const points: Point[] = [];
  for (const row of rows) {
    const parsed = parseValue(row.value);
    const label = row.label.trim();
    if (parsed.ok && label !== "") points.push({ id: row.id, label, value: parsed.value });
  }
  return points;
}

function csvCell(text: string): string {
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(chart: Pick<Chart, "rows" | "valueLabel">): string {
  const header = ["Category", chart.valueLabel.trim() || "Value"].map(csvCell).join(",");
  const lines = chartPoints(chart.rows).map((p) => `${csvCell(p.label)},${p.value}`);
  return [header, ...lines].join("\r\n") + "\r\n";
}

export function formatValue(
  value: number,
  chart: Pick<Chart, "format" | "currency">,
  options: { compact?: boolean; locale?: string } = {},
): string {
  const opts: Intl.NumberFormatOptions = {
    minimumFractionDigits: 0,
    maximumFractionDigits: options.compact ? 1 : 2,
  };
  if (options.compact) opts.notation = "compact";
  if (chart.format === "currency") {
    opts.style = "currency";
    opts.currency = chart.currency;
    opts.currencyDisplay = "narrowSymbol";
  }
  let text: string;
  try {
    text = new Intl.NumberFormat(options.locale, opts).format(value);
  } catch {
    text = `${chart.currency} ${new Intl.NumberFormat(options.locale, { maximumFractionDigits: 2 }).format(value)}`;
  }
  return chart.format === "percent" ? `${text}%` : text;
}

export function fileSlug(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "vizora-chart";
}

export function summarize(points: Point[]) {
  if (points.length === 0) return null;
  let total = 0;
  let max = points[0]!;
  let min = points[0]!;
  for (const p of points) {
    total += p.value;
    if (p.value > max.value) max = p;
    if (p.value < min.value) min = p;
  }
  return { total, average: total / points.length, max, min };
}
