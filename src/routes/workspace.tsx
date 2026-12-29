import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { Copy, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AppShell, TYPE_ICON, useShell } from "@/components/vizora/AppShell";
import { MiniChart } from "@/components/vizora/MiniChart";
import { useVizora } from "@/components/vizora/store";
import { chartPoints } from "@/lib/vizora/data";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — Vizora" },
      { name: "description", content: "All the charts you have saved in your Vizora workspace." },
      { property: "og:title", content: "Workspace — Vizora" },
      { property: "og:description", content: "All the charts you have saved in your Vizora workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkspacePage,
});

function WorkspacePage() {
  return (
    <AppShell>
      <WorkspaceContent />
    </AppShell>
  );
}

function WorkspaceContent() {
  const { profile, charts, addChart, selectChart, duplicateChart } = useVizora();
  const { askDelete } = useShell();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = charts.filter((c) => (c.title.trim() || "Untitled chart").toLowerCase().includes(needle));

  const createChart = () => {
    addChart();
    toast.success("New chart added");
    void navigate({ to: "/studio" });
  };

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Workspace</p>
          <h1 className="mt-2 truncate font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {profile?.workspace}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {charts.length === 0
              ? `Welcome, ${profile?.name}. Your charts will be kept here.`
              : `${charts.length} ${charts.length === 1 ? "chart" : "charts"} saved in this browser.`}
          </p>
        </div>
        {charts.length > 0 && (
          <Button className="h-11 rounded-xl px-5 font-semibold shadow-lift active:translate-y-px" onClick={createChart}>
            <Plus /> Add a chart
          </Button>
        )}
      </div>

      {charts.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-input bg-card px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
            <Plus className="size-7" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-bold tracking-tight">No charts yet</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Start with an empty chart and type in your own numbers. Nothing is filled in for you.
          </p>
          <Button className="mt-6 h-12 rounded-xl px-6 text-base font-semibold shadow-lift active:translate-y-px" onClick={createChart}>
            <Plus /> Add a chart
          </Button>
        </div>
      ) : (
        <>
        <div className="relative mt-7 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your charts"
            aria-label="Search your charts"
            className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-3 text-sm shadow-soft transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20"
          />
        </div>
        {shown.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-input bg-card px-6 py-12 text-center">
            <p className="font-semibold">No chart is called “{query.trim()}”</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another name, or clear the search to see everything.</p>
            <Button variant="outline" className="mt-4 rounded-lg bg-card" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </div>
        )}
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((chart) => {
            const Icon = TYPE_ICON[chart.type];
            const count = chartPoints(chart.rows).length;
            const title = chart.title.trim() || "Untitled chart";
            return (
              <li
                key={chart.id}
                className="group relative flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift"
              >
                <MiniChart chart={chart} />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">
                      <button
                        type="button"
                        className="rounded-sm text-left after:absolute after:inset-0 after:rounded-2xl"
                        onClick={() => {
                          selectChart(chart.id);
                          void navigate({ to: "/studio" });
                        }}
                      >
                        {title}
                      </button>
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      <Icon className="mr-1 inline size-3.5 align-[-2px]" />
                      <span className="capitalize">{chart.type}</span> · {count} {count === 1 ? "point" : "points"} ·
                      edited {formatDistanceToNow(chart.updatedAt, { addSuffix: true })}
                    </p>
                  </div>
                  <div className="relative z-10 flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg text-muted-foreground"
                      aria-label={`Duplicate ${title}`}
                      onClick={() => {
                        duplicateChart(chart.id);
                        toast.success("Chart duplicated");
                      }}
                    >
                      <Copy />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete ${title}`}
                      onClick={() => askDelete(chart.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        </>
      )}
    </div>
  );
}
