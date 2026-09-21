import { Link } from "@tanstack/react-router";
import { Cpu } from "lucide-react";

const links = [
  { to: "/", label: "Home", exact: true },
  { to: "/builder", label: "Builder" },
  { to: "/parts", label: "Parts" },
  { to: "/saved", label: "Saved builds" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Cpu className="size-4" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight">PCForge</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: "exact" in l ? l.exact : false }}
              activeProps={{ className: "bg-secondary text-foreground" }}
              inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
              className="rounded-md px-3 py-1.5 transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          to="/builder"
          className="ml-auto hidden rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
        >
          Start a build
        </Link>
      </div>
    </header>
  );
}
