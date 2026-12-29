import { useEffect, useState } from "react";
import { AlertCircle, ChevronDown, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { currencySymbol } from "@/lib/vizora/currencies";
import { emptyRows, newId, rowIssues, type Chart, type Row } from "@/lib/vizora/data";
import { SAMPLES } from "@/lib/vizora/samples";
import { cn } from "@/lib/utils";

import { useVizora } from "./store";

const cell =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20";
const cellError = "border-destructive hover:border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20";

export function DataEditor({ chart }: { chart: Chart }) {
  const { updateChart, undo } = useVizora();
  const [focusId, setFocusId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusId) return;
    document.getElementById(`label-${focusId}`)?.focus();
    setFocusId(null);
  }, [focusId]);

  const setRows = (rows: Row[], tag?: string) => updateChart(chart.id, { rows }, tag);
  const editRow = (id: string, patch: Partial<Row>, field: string) =>
    setRows(
      chart.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      `row:${id}:${field}`,
    );
  const addRow = () => {
    const row: Row = { id: newId(), label: "", value: "" };
    setRows([...chart.rows, row]);
    setFocusId(row.id);
  };
  const deleteRow = (id: string) => {
    setRows(chart.rows.filter((r) => r.id !== id));
    toast.success("Row deleted", { action: { label: "Undo", onClick: undo } });
  };

  const unit =
    chart.format === "currency" ? currencySymbol(chart.currency) : chart.format === "percent" ? "%" : null;
  const problems = chart.rows.filter((r) => {
    const issues = rowIssues(r);
    return issues.label !== undefined || issues.value !== undefined;
  }).length;

  return (
    <section aria-labelledby="data-title" className="rounded-2xl border border-border bg-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
        <div>
          <h2 id="data-title" className="font-display text-lg font-bold tracking-tight">
            Data
          </h2>
          <p className="text-sm text-muted-foreground">Type your own categories and numbers.</p>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 rounded-lg">
                <Sparkles /> Load example <ChevronDown className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                Replaces the rows in this chart
              </DropdownMenuLabel>
              {SAMPLES.map((sample) => (
                <DropdownMenuItem
                  key={sample.id}
                  className="flex-col items-start gap-0.5 py-2"
                  onSelect={() => {
                    updateChart(chart.id, {
                      rows: sample.rows.map(([label, value]) => ({ id: newId(), label, value })),
                      valueLabel: sample.valueLabel,
                      format: sample.format,
                    });
                    toast.success(`${sample.name} example loaded`, { action: { label: "Undo", onClick: undo } });
                  }}
                >
                  <span className="font-medium">{sample.name}</span>
                  <span className="text-xs text-muted-foreground">{sample.description}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="h-9 rounded-lg text-muted-foreground">
                <RotateCcw /> Reset data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset the data in this chart?</AlertDialogTitle>
                <AlertDialogDescription>
                  All {chart.rows.length} rows will be cleared and you will start from three empty rows. The title,
                  color and other settings stay as they are.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my data</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setRows(emptyRows());
                    toast.success("Data reset", { action: { label: "Undo", onClick: undo } });
                  }}
                >
                  Reset data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
        <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_2.5rem] gap-2 px-0.5 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span id="col-label">Category</span>
          <span id="col-value">Value{unit ? ` (${unit})` : ""}</span>
          <span className="sr-only">Remove</span>
        </div>

        {chart.rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <p className="font-medium">No rows yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a row to start entering your data.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {chart.rows.map((row, index) => {
              const issues = rowIssues(row);
              const message = issues.value ?? issues.label;
              return (
                <li key={row.id} className="animate-rise">
                  <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_2.5rem] items-center gap-2">
                    <input
                      id={`label-${row.id}`}
                      className={cn(cell, issues.label && cellError)}
                      value={row.label}
                      placeholder={index === 0 ? "e.g. January" : "Category"}
                      aria-label={`Category for row ${index + 1}`}
                      aria-invalid={issues.label !== undefined}
                      aria-describedby={message ? `error-${row.id}` : undefined}
                      maxLength={60}
                      onChange={(e) => editRow(row.id, { label: e.target.value }, "label")}
                    />
                    <input
                      className={cn(cell, "text-right tabular-nums", issues.value && cellError)}
                      value={row.value}
                      placeholder="0"
                      inputMode="decimal"
                      aria-label={`Value for row ${index + 1}`}
                      aria-invalid={issues.value !== undefined}
                      aria-describedby={message ? `error-${row.id}` : undefined}
                      maxLength={24}
                      onChange={(e) => editRow(row.id, { value: e.target.value }, "value")}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && index === chart.rows.length - 1) {
                          e.preventDefault();
                          addRow();
                        }
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete row ${index + 1}`}
                      onClick={() => deleteRow(row.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  {message && (
                    <p id={`error-${row.id}`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5 shrink-0" />
                      Row {index + 1}: {[issues.label, issues.value].filter(Boolean).join(" ")}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <Button
          variant="outline"
          className="mt-3 h-10 w-full rounded-lg border-dashed text-primary hover:border-primary/50 hover:bg-accent"
          onClick={addRow}
        >
          <Plus /> Add Row
        </Button>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground" aria-live="polite">
          {problems > 0
            ? `${problems} ${problems === 1 ? "row needs" : "rows need"} fixing and ${problems === 1 ? "is" : "are"} left out of the chart until then.`
            : "Tip: press Enter in the last value to add another row. Negative numbers and decimals work too."}
        </p>
      </div>
    </section>
  );
}
