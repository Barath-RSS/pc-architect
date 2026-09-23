import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { catalogue, categoryMeta } from "@/data";
import type { CategoryId } from "@/data/types";
import { partSummary } from "@/components/PartPicker";
import { formatPrice } from "@/lib/buildStore";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/parts")({
  head: () => ({
    meta: [
      { title: "Component database — PCForge" },
      {
        name: "description",
        content:
          "Browse every processor, motherboard, graphics card, cooler, drive, power supply, case and fan kit in the PCForge database with full specifications.",
      },
      { property: "og:title", content: "Component database — PCForge" },
      {
        property: "og:description",
        content: "Full specifications for every component available in the PCForge configurator.",
      },
    ],
  }),
  component: PartsPage,
});

function PartsPage() {
  const [active, setActive] = useState<CategoryId>("cpu");
  const [query, setQuery] = useState("");

  const parts = (catalogue[active] as ReadonlyArray<{ id: string; brand: string; model: string; price: number }>).filter(
    (p) => `${p.brand} ${p.model}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold tracking-tight">Component database</h1>
      <p className="text-sm text-muted-foreground">
        Specifications behind every calculation in the builder.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {categoryMeta.map((m) => (
          <button
            key={m.id}
            onClick={() => setActive(m.id)}
            className={cn(
              "rounded-md border px-3 py-1.5 text-sm transition-colors",
              active === m.id
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {m.short}
          </button>
        ))}
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by brand or model"
        className="mt-4 h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
      />

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {parts.map((p) => (
          <article key={p.id} className="panel p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-medium">
                <span className="text-muted-foreground">{p.brand}</span> {p.model}
              </h2>
              <span className="num text-sm text-primary">{formatPrice(p.price)}</span>
            </div>
            <ul className="num mt-2 space-y-1 text-[11px] text-muted-foreground">
              {partSummary(active, p).map((line) => (
                <li key={line}>· {line}</li>
              ))}
            </ul>
          </article>
        ))}
        {parts.length === 0 && (
          <p className="text-sm text-muted-foreground">No components match that search.</p>
        )}
      </div>
    </div>
  );
}
