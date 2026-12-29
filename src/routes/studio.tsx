import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CloudOff, Download, FileSpreadsheet, ImageDown, Loader2, Plus, Redo2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppShell } from "@/components/vizora/AppShell";
import { ChartPreview } from "@/components/vizora/ChartPreview";
import { Customize } from "@/components/vizora/Customize";
import { DataEditor } from "@/components/vizora/DataEditor";
import { useVizora } from "@/components/vizora/store";
import { chartPoints, fileSlug, toCsv } from "@/lib/vizora/data";
import { buildSvgFile, deliverFile } from "@/lib/vizora/export";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Chart Editor — Vizora" },
      { name: "description", content: "Edit your data and see it as a bar, line or area chart instantly." },
      { property: "og:title", content: "Chart Editor — Vizora" },
      { property: "og:description", content: "Edit your data and see it as a bar, line or area chart instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudioPage,
});

function StudioPage() {
  const { activeChart, addChart, updateChart, undo, redo, canUndo, canRedo, saveStatus } = useVizora();
  const chartHost = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const hasPoints = activeChart ? chartPoints(activeChart.rows).length > 0 : false;
  const needData = () =>
    toast.error("Nothing to export yet", {
      description: "Add at least one row with a category and a number first.",
    });

  const exportSvg = () => {
    const svg = chartHost.current?.querySelector<SVGSVGElement>("svg.recharts-surface");
    if (!activeChart || !hasPoints || !svg) {
      needData();
      return;
    }
    const file = buildSvgFile(svg, activeChart.title.trim() || "Untitled chart", activeChart.valueLabel.trim());
    void deliverFile(new Blob([file], { type: "image/svg+xml;charset=utf-8" }), `${fileSlug(activeChart.title)}.svg`);
    toast.success("Chart exported as SVG");
  };

  const exportCsv = () => {
    if (!activeChart || !hasPoints) {
      needData();
      return;
    }
    void deliverFile(new Blob([toCsv(activeChart)], { type: "text/csv;charset=utf-8" }), `${fileSlug(activeChart.title)}.csv`);
    toast.success("Data exported as CSV");
  };

  const actions = (
    <>
      <span
        role="status"
        aria-live="polite"
        className="mr-1 flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground shadow-soft"
      >
        {saveStatus === "saving" && <Loader2 className="size-3.5 animate-spin" />}
        {saveStatus === "saved" && <Check className="size-3.5 text-success" />}
        {saveStatus === "unavailable" && <CloudOff className="size-3.5 text-destructive" />}
        <span className={saveStatus === "unavailable" ? "" : "max-sm:sr-only"}>
          {saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "Saved" : "Not saved"}
        </span>
      </span>
      <Button variant="outline" size="sm" className="h-9 rounded-lg bg-card max-md:w-9 max-md:px-0" disabled={!canUndo} onClick={undo} aria-label="Undo" title="Undo (Ctrl+Z)">
        <Undo2 /> <span className="max-md:hidden">Undo</span>
      </Button>
      <Button variant="outline" size="sm" className="h-9 rounded-lg bg-card max-md:w-9 max-md:px-0" disabled={!canRedo} onClick={redo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
        <Redo2 /> <span className="max-md:hidden">Redo</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="h-9 rounded-lg font-semibold max-sm:w-9 max-sm:px-0" disabled={!activeChart} aria-label="Export">
            <Download /> <span className="max-sm:hidden">Export</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={exportSvg}>
            <ImageDown /> Chart as SVG image
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={exportCsv}>
            <FileSpreadsheet /> Data as CSV file
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );

  return (
    <AppShell crumb={activeChart ? activeChart.title.trim() || "Untitled chart" : undefined} actions={actions}>
      <div className="animate-rise">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Data Studio</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Chart Editor</h1>
        <p className="mt-2 text-muted-foreground">Turn your numbers into clear, shareable visuals.</p>
      </div>

      {activeChart ? (
        <div className="mt-7 grid gap-6 2xl:grid-cols-[minmax(0,1fr)_27rem]">
          <div className="min-w-0 2xl:sticky 2xl:top-22 2xl:self-start">
            <ChartPreview
              chart={activeChart}
              hostRef={chartHost}
              onTypeChange={(type) => updateChart(activeChart.id, { type })}
            />
          </div>
          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2 2xl:grid-cols-1">
            <DataEditor chart={activeChart} />
            <Customize chart={activeChart} />
          </div>
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-input bg-card px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
            <Plus className="size-7" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-bold tracking-tight">No chart open</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Add a chart to start typing your data, or go back to your workspace.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              className="h-11 rounded-xl px-5 font-semibold shadow-lift"
              onClick={() => {
                addChart();
                toast.success("New chart added");
              }}
            >
              <Plus /> Add a chart
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl bg-card px-5">
              <Link to="/workspace">Back to workspace</Link>
            </Button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
