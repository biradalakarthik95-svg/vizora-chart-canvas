import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  AreaChart,
  BarChart3,
  ChevronRight,
  LayoutGrid,
  LineChart,
  Menu,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ChartType } from "@/lib/vizora/data";
import { cn } from "@/lib/utils";

import { Logo } from "./Logo";
import { useVizora } from "./store";

export const TYPE_ICON: Record<ChartType, typeof BarChart3> = {
  bar: BarChart3,
  line: LineChart,
  area: AreaChart,
};

const ShellContext = createContext<{ askDelete: (id: string) => void }>({ askDelete: () => undefined });

/** Lets pages inside the shell open the shared "delete chart" confirmation. */
export function useShell() {
  return useContext(ShellContext);
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "V";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + second).toUpperCase();
}

function SidebarBody({
  onNavigate,
  onAskDelete,
}: {
  onNavigate: () => void;
  onAskDelete: (id: string) => void;
}) {
  const { charts, activeId, addChart, selectChart, profile } = useVizora();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const inStudio = pathname.startsWith("/studio");

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <Link to="/workspace" onClick={onNavigate} className="inline-flex rounded-lg" aria-label="Vizora workspace">
          <Logo />
        </Link>
      </div>

      <div className="px-4">
        <Button
          className="h-11 w-full rounded-xl text-sm font-semibold shadow-lift active:translate-y-px"
          onClick={() => {
            addChart();
            onNavigate();
            toast.success("New chart added");
            void navigate({ to: "/studio" });
          }}
        >
          <Plus /> New Chart
        </Button>
        <Link
          to="/workspace"
          onClick={onNavigate}
          className={cn(
            "mt-3 flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            pathname.startsWith("/workspace") && "bg-accent text-accent-foreground",
          )}
        >
          <LayoutGrid className="size-4" /> All charts
        </Link>
      </div>

      <div className="mt-6 flex items-center justify-between px-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Saved charts</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
          {charts.length}
        </span>
      </div>

      <nav aria-label="Saved charts" className="mt-2 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {charts.length === 0 ? (
          <p className="mx-2 mt-2 rounded-lg border border-dashed border-border px-3 py-4 text-sm leading-relaxed text-muted-foreground">
            Nothing saved yet. Press <span className="font-medium text-foreground">New Chart</span> to start.
          </p>
        ) : (
          <ul className="space-y-1">
            {charts.map((chart) => {
              const Icon = TYPE_ICON[chart.type];
              const selected = inStudio && chart.id === activeId;
              return (
                <li key={chart.id} className="group relative">
                  <button
                    type="button"
                    aria-current={selected ? "page" : undefined}
                    onClick={() => {
                      selectChart(chart.id);
                      onNavigate();
                      void navigate({ to: "/studio" });
                    }}
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 rounded-lg pl-3 pr-10 text-left text-sm transition-colors",
                      selected
                        ? "bg-accent font-semibold text-accent-foreground"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />
                    <span className="min-w-0 flex-1 truncate">{chart.title || "Untitled chart"}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${chart.title || "Untitled chart"}`}
                    onClick={() => onAskDelete(chart.id)}
                    className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 max-xl:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
            {profile ? initials(profile.name) : <UserRound className="size-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{profile?.name ?? "Profile"}</span>
            <span className="block truncate text-xs text-muted-foreground">Edit profile</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

export function AppShell({
  crumb,
  actions,
  children,
}: {
  crumb?: string | undefined;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { hydrated, profile, charts, deleteChart, undo } = useVizora();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const doomed = charts.find((c) => c.id === pendingDelete);

  useEffect(() => {
    if (hydrated && !profile) void navigate({ to: "/" });
  }, [hydrated, profile, navigate]);

  if (!hydrated || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-live="polite">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Opening your workspace…
        </div>
      </div>
    );
  }

  return (
    <ShellContext.Provider value={{ askDelete: setPendingDelete }}>
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-68 shrink-0 border-r border-border bg-sidebar xl:block">
        <SidebarBody onNavigate={() => undefined} onAskDelete={setPendingDelete} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 xl:px-8">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0 xl:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar p-0">
              <SheetTitle className="sr-only">Vizora menu</SheetTitle>
              <SheetDescription className="sr-only">Create a chart or open a saved one.</SheetDescription>
              <SidebarBody
                onNavigate={() => setMenuOpen(false)}
                onAskDelete={(id) => {
                  setMenuOpen(false);
                  setPendingDelete(id);
                }}
              />
            </SheetContent>
          </Sheet>

          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              <li className={cn("min-w-0", crumb ? "hidden shrink-0 sm:block" : "")}>
                <Link
                  to="/workspace"
                  className="block max-w-48 truncate rounded-md px-1.5 py-1 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  {...(crumb ? {} : { "aria-current": "page" as const })}
                >
                  {profile.workspace}
                </Link>
              </li>
              {crumb && (
                <>
                  <li aria-hidden="true" className="hidden text-muted-foreground sm:block">
                    <ChevronRight className="size-4" />
                  </li>
                  <li className="min-w-0 truncate px-1.5 font-semibold" aria-current="page">
                    {crumb}
                  </li>
                </>
              )}
            </ol>
          </nav>

          {actions && <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">{actions}</div>}
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{doomed?.title || "Untitled chart"}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The chart and its data will be removed from this browser. You can undo right after deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep chart</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDelete) {
                  deleteChart(pendingDelete);
                  toast.success("Chart deleted", { action: { label: "Undo", onClick: undo } });
                }
                setPendingDelete(null);
              }}
            >
              Delete chart
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </ShellContext.Provider>
  );
}
