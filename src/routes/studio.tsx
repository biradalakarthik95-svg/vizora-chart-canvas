import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartPreview } from "@/components/vizora/ChartPreview";
import { ChartTypePicker } from "@/components/vizora/ChartTypePicker";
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
  const [tab, setTab] = useState("data");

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
      <div className="animate-rise flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Data Studio</p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight">Chart Editor</h1>
        </div>
        <p className="pb-1 text-sm text-muted-foreground">Turn your numbers into clear, shareable visuals.</p>
      </div>

      {activeChart ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-6">
          <div className="min-w-0 space-y-4 lg:sticky lg:top-22 lg:order-2 lg:self-start">
            <ChartTypePicker value={activeChart.type} onChange={(type) => updateChart(activeChart.id, { type })} />
            <ChartPreview chart={activeChart} hostRef={chartHost} />
          </div>

          <Tabs
            value={tab}
            onValueChange={setTab}
            className="min-w-0 rounded-2xl border border-border bg-card shadow-soft lg:order-1"
          >
            <div className="border-b border-border p-3">
              <TabsList className="grid h-11 w-full grid-cols-3 rounded-xl p-1">
                {[
                  { id: "data", label: "Data" },
                  { id: "customize", label: "Customize" },
                  { id: "export", label: "Export" },
                ].map((step, index) => (
                  <TabsTrigger
                    key={step.id}
                    value={step.id}
                    className="group h-9 gap-1.5 rounded-lg px-2 data-[state=active]:bg-card data-[state=active]:shadow-soft"
                  >
                    <span className="flex size-5 items-center justify-center rounded-full bg-border text-[11px] font-bold text-muted-foreground group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground">
                      {index + 1}
                    </span>
                    {step.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            <TabsContent value="data" className="mt-0">
              <DataEditor chart={activeChart} />
            </TabsContent>
            <TabsContent value="customize" className="mt-0">
              <Customize chart={activeChart} />
            </TabsContent>
            <TabsContent value="export" className="mt-0 px-5 pb-6 pt-5 sm:px-6">
              <h2 className="font-display text-lg font-bold tracking-tight">Export</h2>
              <p className="text-sm text-muted-foreground">Download your chart or the numbers behind it.</p>
              <div className="mt-5 space-y-3">
                {[
                  { icon: ImageDown, title: "Download chart (SVG)", text: "A sharp image for slides, reports and posters.", run: exportSvg },
                  { icon: FileSpreadsheet, title: "Download data (CSV)", text: "Opens in Excel, Google Sheets and Numbers.", run: exportCsv },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={item.run}
                    className="group flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3.5 text-left transition-all hover:border-primary/40 hover:bg-accent hover:shadow-soft active:scale-[0.99]"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <item.icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{item.title}</span>
                      <span className="block text-xs text-muted-foreground">{item.text}</span>
                    </span>
                    <Download className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {hasPoints
                  ? "Files are named after your chart title and use exactly the data shown in the preview."
                  : "Add at least one row with a category and a number before exporting."}
              </p>
            </TabsContent>
          </Tabs>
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
