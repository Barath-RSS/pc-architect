import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { categoryMeta } from "@/data";
import type { CategoryId } from "@/data/types";
import { useBuild, formatPrice } from "@/lib/buildStore";
import { PartPicker } from "@/components/PartPicker";
import { LiveAnalyzer } from "@/components/LiveAnalyzer";
import { runAllChecks } from "@/lib/compatibilityEngine";
import { buildTotalPrice } from "@/lib/scoreEngine";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/builder")({
  head: () => ({
    meta: [
      { title: "PC Builder & Live Analyzer — PCForge" },
      {
        name: "description",
        content:
          "Pick every part of your PC and see live compatibility checks, power headroom, estimated frame rates, connectivity and a final build score.",
      },
      { property: "og:title", content: "PC Builder & Live Analyzer — PCForge" },
      {
        property: "og:description",
        content:
          "Interactive custom PC configurator with live compatibility, power and performance analysis.",
      },
    ],
  }),
  component: BuilderPage,
});

function BuilderPage() {
  const { build, select, toggleStorage, reset, saveCurrent } = useBuild();
  const [active, setActive] = useState<CategoryId>("cpu");
  const [name, setName] = useState("");

  const checks = runAllChecks(build);
  const price = buildTotalPrice(build);

  const statusFor = (id: CategoryId) => {
    const c = checks.find((k) => k.category === id);
    return c?.status ?? "pending";
  };

  const chosenLabel = (id: CategoryId) => {
    if (id === "storage")
      return build.storage.length ? `${build.storage.length} drive(s)` : "Not selected";
    const part = build[id as Exclude<CategoryId, "storage">];
    return part ? part.model : "Not selected";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Build your PC</h1>
          <p className="text-sm text-muted-foreground">
            Every selection re-runs the compatibility, power and performance analysis on the right.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name this build"
            className="h-9 w-40 rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
          />
          <button
            onClick={() => {
              saveCurrent(name);
              setName("");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Save className="size-4" /> Save
          </button>
          <button
            onClick={reset}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-4" /> Reset
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,420px)]">
        {/* Step rail */}
        <aside className="panel h-fit p-2 lg:sticky lg:top-20">
          <ol className="space-y-1">
            {categoryMeta.map((m, i) => {
              const status = statusFor(m.id);
              return (
                <li key={m.id}>
                  <button
                    onClick={() => setActive(m.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left transition-colors",
                      active === m.id ? "bg-secondary" : "hover:bg-secondary/60",
                    )}
                  >
                    <span className="num w-4 text-[11px] text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm">{m.label}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {chosenLabel(m.id)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        status === "compatible"
                          ? "bg-success"
                          : status === "warning"
                            ? "bg-warning"
                            : status === "incompatible"
                              ? "bg-destructive"
                              : "bg-muted",
                      )}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-2 border-t border-border px-2.5 pt-2">
            <p className="label-caps">Total</p>
            <p className="num text-lg font-semibold text-primary">{formatPrice(price)}</p>
          </div>
        </aside>

        {/* Picker */}
        <main className="panel p-4">
          <PartPicker category={active} build={build} onSelect={select} onToggleStorage={toggleStorage} />
        </main>

        {/* Live analyzer */}
        <div className="lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
          <LiveAnalyzer build={build} />
        </div>
      </div>
    </div>
  );
}
