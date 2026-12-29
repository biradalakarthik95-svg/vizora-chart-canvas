import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BarChart3, PencilLine, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyPicker } from "@/components/vizora/CurrencyPicker";
import { Logo } from "@/components/vizora/Logo";
import { useVizora } from "@/components/vizora/store";
import { guessCurrency } from "@/lib/vizora/currencies";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vizora — Data to visuals, instantly" },
      {
        name: "description",
        content: "Set up your Vizora profile, then turn the numbers you type into clear bar, line and area charts.",
      },
      { property: "og:title", content: "Vizora — Data to visuals, instantly" },
      {
        property: "og:description",
        content: "Set up your Vizora profile, then turn the numbers you type into clear bar, line and area charts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

const ROLES = ["Student", "Teacher", "Professional", "Other"];

const STEPS = [
  { icon: UserRound, title: "Set up your profile", text: "Your name, workspace and currency." },
  { icon: PencilLine, title: "Add a chart", text: "Type your own categories and numbers." },
  { icon: BarChart3, title: "See it instantly", text: "Switch between bar, line and area." },
];

const field =
  "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm transition-colors placeholder:text-muted-foreground/70 hover:border-primary/40 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-primary/20";

function ProfilePage() {
  const { hydrated, profile, saveProfile, charts } = useVizora();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [role, setRole] = useState("Student");
  const [workspace, setWorkspace] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [errors, setErrors] = useState<{ name?: string; workspace?: string }>({});

  useEffect(() => {
    if (!hydrated) return;
    if (profile) {
      setName(profile.name);
      setRole(profile.role);
      setWorkspace(profile.workspace);
      setCurrency(profile.currency);
    } else {
      setCurrency(guessCurrency());
    }
  }, [hydrated, profile]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: { name?: string; workspace?: string } = {};
    if (name.trim() === "") next.name = "Please enter your name.";
    if (workspace.trim() === "") next.workspace = "Give your workspace a name.";
    setErrors(next);
    if (next.name || next.workspace) {
      document.getElementById(next.name ? "profile-name" : "profile-workspace")?.focus();
      return;
    }
    saveProfile({ name: name.trim(), role, workspace: workspace.trim(), currency });
    toast.success(profile ? "Profile updated" : `Welcome to Vizora, ${name.trim().split(/\s+/)[0]}!`);
    void navigate({ to: "/workspace" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="bg-brand relative flex flex-col justify-between overflow-hidden px-6 py-8 text-primary-foreground sm:px-10 lg:px-14 lg:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary-foreground/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-primary-foreground/5" />

        <Logo inverted className="relative" />

        <div className="relative mt-10 lg:mt-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary-foreground/70">Data Studio</p>
          <h1 className="mt-3 max-w-md font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            Data to visuals, instantly.
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-primary-foreground/80">
            Type your numbers, get a clean chart. Built for students and first-time chart makers.
          </p>

          <ol className="mt-8 hidden space-y-4 sm:block lg:mt-12">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15">
                  <step.icon className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">
                    {index + 1}. {step.title}
                  </span>
                  <span className="block text-sm text-primary-foreground/75">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <p className="relative mt-10 hidden text-sm text-primary-foreground/70 lg:block">
          No sign-up needed. Everything stays in this browser.
        </p>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <form onSubmit={submit} noValidate className="animate-rise w-full max-w-md">
          <p className="text-sm font-semibold text-primary">Step 1 of 3</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
            {profile ? "Your profile" : "Create your profile"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {profile
              ? "Update your details, then head back to your charts."
              : "Tell us who is making the charts. It takes ten seconds."}
          </p>

          <div className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Your name</Label>
              <input
                id="profile-name"
                className={field}
                value={name}
                maxLength={60}
                autoComplete="name"
                placeholder="e.g. Karthik"
                aria-invalid={errors.name !== undefined}
                aria-describedby={errors.name ? "profile-name-error" : undefined}
                onChange={(e) => setName(e.target.value)}
              />
              {errors.name && (
                <p id="profile-name-error" role="alert" className="text-xs font-medium text-destructive">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-role">I am a</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="profile-role" className="h-11 w-full rounded-lg bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-workspace">Workspace name</Label>
              <input
                id="profile-workspace"
                className={field}
                value={workspace}
                maxLength={40}
                placeholder="e.g. Science fair project"
                aria-invalid={errors.workspace !== undefined}
                aria-describedby={errors.workspace ? "profile-workspace-error" : "profile-workspace-hint"}
                onChange={(e) => setWorkspace(e.target.value)}
              />
              {errors.workspace ? (
                <p id="profile-workspace-error" role="alert" className="text-xs font-medium text-destructive">
                  {errors.workspace}
                </p>
              ) : (
                <p id="profile-workspace-hint" className="text-xs text-muted-foreground">
                  The place where all your charts are kept.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-currency">Default currency</Label>
              <CurrencyPicker id="profile-currency" value={currency} onChange={setCurrency} />
              <p className="text-xs text-muted-foreground">
                Used for money values in new charts. You can change it on any chart.
              </p>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!hydrated}
            className="mt-6 h-12 w-full rounded-xl text-base font-semibold shadow-lift active:translate-y-px"
          >
            {profile ? "Save and open workspace" : "Continue to workspace"} <ArrowRight />
          </Button>
          {profile && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {charts.length} {charts.length === 1 ? "chart" : "charts"} saved in “{profile.workspace}”.
            </p>
          )}
        </form>
      </main>
    </div>
  );
}
