import { cn } from "@/lib/utils";

export function StatBar({
  label,
  value,
  max = 100,
  suffix = "",
  tone = "primary",
}: {
  label: string;
  value: number;
  max?: number;
  suffix?: string;
  tone?: "primary" | "success" | "warning" | "destructive" | "info" | "accent";
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    destructive: "bg-destructive",
    info: "bg-info",
    accent: "bg-accent",
  }[tone];

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="label-caps">{label}</span>
        <span className="num text-sm text-foreground">
          {Math.round(value)}
          {suffix}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-all duration-500", fill)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
