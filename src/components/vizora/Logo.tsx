import { cn } from "@/lib/utils";

export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <rect
        width="64"
        height="64"
        rx="16"
        className={inverted ? "fill-primary-foreground" : "fill-primary"}
      />
      <g className={inverted ? "stroke-primary fill-primary" : "stroke-primary-foreground fill-primary-foreground"}>
        <path d="M16 20l16 25 16-25" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="16" cy="20" r="5" stroke="none" />
        <circle cx="48" cy="20" r="5" stroke="none" />
        <circle cx="32" cy="45" r="5" stroke="none" opacity="0.7" />
      </g>
    </svg>
  );
}

export function Logo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark inverted={inverted} />
      <span
        className={cn(
          "font-display text-xl font-extrabold tracking-tight",
          inverted ? "text-primary-foreground" : "text-foreground",
        )}
      >
        Vizora
      </span>
    </span>
  );
}
