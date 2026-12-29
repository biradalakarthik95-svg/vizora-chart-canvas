import { Check } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Chart, ValueFormat } from "@/lib/vizora/data";
import { cn } from "@/lib/utils";

import { CurrencyPicker } from "./CurrencyPicker";
import { useVizora } from "./store";

const SWATCHES = ["#5145CB", "#2563EB", "#0E9F6E", "#E08A00", "#D92D4B", "#C026D3", "#0891B2", "#20223A"];

const field =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20";

export function Customize({ chart }: { chart: Chart }) {
  const { updateChart } = useVizora();

  return (
    <section aria-labelledby="style-title" className="rounded-2xl border border-border bg-card shadow-soft">
      <div className="px-5 pt-5 sm:px-6">
        <h2 id="style-title" className="font-display text-lg font-bold tracking-tight">
          Customize
        </h2>
        <p className="text-sm text-muted-foreground">Changes show in the preview right away.</p>
      </div>

      <div className="grid gap-5 px-5 pb-6 pt-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-1">
        <div className="space-y-2">
          <Label htmlFor="chart-title">Chart title</Label>
          <input
            id="chart-title"
            className={field}
            value={chart.title}
            maxLength={80}
            placeholder="e.g. Class attendance this week"
            onChange={(e) => updateChart(chart.id, { title: e.target.value }, "title")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="value-label">Value label</Label>
          <input
            id="value-label"
            className={field}
            value={chart.valueLabel}
            maxLength={40}
            placeholder="e.g. Sales, Students, kWh"
            onChange={(e) => updateChart(chart.id, { valueLabel: e.target.value }, "valueLabel")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="value-format">Show values as</Label>
          <Select
            value={chart.format}
            onValueChange={(format) => updateChart(chart.id, { format: format as ValueFormat })}
          >
            <SelectTrigger id="value-format" className="h-10 w-full rounded-lg bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="number">Plain number</SelectItem>
              <SelectItem value="currency">Money (currency)</SelectItem>
              <SelectItem value="percent">Percent (%)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {chart.format === "currency" && (
          <div className="space-y-2">
            <Label htmlFor="chart-currency">Currency</Label>
            <CurrencyPicker
              id="chart-currency"
              value={chart.currency}
              onChange={(currency) => updateChart(chart.id, { currency })}
            />
          </div>
        )}

        <div className="space-y-2 sm:col-span-2 lg:col-span-1">
          <span id="color-label" className="text-sm font-medium leading-none">
            Chart color
          </span>
          <div role="group" aria-labelledby="color-label" className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((color) => {
              const selected = chart.color.toLowerCase() === color.toLowerCase();
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`Use color ${color}`}
                  aria-pressed={selected}
                  onClick={() => updateChart(chart.id, { color })}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110 active:scale-95",
                    selected && "ring-2 ring-foreground/70",
                  )}
                  style={{ backgroundColor: color }}
                >
                  {selected && <Check className="size-4 text-primary-foreground" />}
                </button>
              );
            })}
            <label className="ml-1 flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card pl-1.5 pr-3 text-sm transition-colors hover:border-primary/40 focus-within:border-primary">
              <input
                type="color"
                aria-label="Pick a custom color"
                value={chart.color}
                onChange={(e) => updateChart(chart.id, { color: e.target.value }, "color")}
                className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-medium uppercase tabular-nums">{chart.color}</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 sm:col-span-2 lg:col-span-1">
          <div>
            <Label htmlFor="grid-toggle">Grid lines</Label>
            <p className="text-xs text-muted-foreground">Light guide lines behind the chart.</p>
          </div>
          <Switch
            id="grid-toggle"
            checked={chart.showGrid}
            onCheckedChange={(showGrid) => updateChart(chart.id, { showGrid })}
          />
        </div>
      </div>
    </section>
  );
}
