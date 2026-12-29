import type { ChartType } from "@/lib/vizora/data";
import { cn } from "@/lib/utils";

import { TYPE_ICON } from "./AppShell";

const TYPES: Array<{ id: ChartType; label: string; hint: string }> = [
  { id: "bar", label: "Bar", hint: "Compare categories" },
  { id: "line", label: "Line", hint: "Show a trend" },
  { id: "area", label: "Area", hint: "Show volume over time" },
];

/** Chart type cards: the selected one is tinted and outlined. */
export function ChartTypePicker({ value, onChange }: { value: ChartType; onChange: (type: ChartType) => void }) {
  return (
    <div role="group" aria-label="Chart type" className="grid grid-cols-3 gap-2 sm:gap-3">
      {TYPES.map((type) => {
        const Icon = TYPE_ICON[type.id];
        const selected = value === type.id;
        return (
          <button
            key={type.id}
            type="button"
            aria-label={type.label}
            aria-pressed={selected}
            onClick={() => onChange(type.id)}
            className={cn(
              "flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition-all active:scale-[0.98] sm:p-3",
              selected
                ? "border-primary bg-accent shadow-soft ring-1 ring-primary"
                : "border-border hover:border-primary/40 hover:shadow-soft",
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-4.5" />
            </span>
            <span className="min-w-0">
              <span className={cn("block text-sm font-semibold", selected && "text-accent-foreground")}>
                {type.label}
              </span>
              <span className="hidden truncate text-xs text-muted-foreground sm:block">{type.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
