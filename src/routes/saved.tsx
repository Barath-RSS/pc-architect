import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { deserialise, useBuild, formatPrice } from "@/lib/buildStore";
import { buildTotalPrice, scoreBuild } from "@/lib/scoreEngine";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved builds — PCForge" },
      {
        name: "description",
        content: "Your saved PC configurations with scores and prices, ready to reload into the builder.",
      },
      { property: "og:title", content: "Saved builds — PCForge" },
      {
        property: "og:description",
        content: "Reload any saved PCForge configuration back into the builder.",
      },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const { savedBuilds, loadSelection, deleteSaved } = useBuild();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold tracking-tight">Saved builds</h1>
      <p className="text-sm text-muted-foreground">
        Builds are stored in this browser. Load one to continue editing it.
      </p>

      {savedBuilds.length === 0 ? (
        <div className="panel mt-6 p-8 text-center">
          <p className="text-sm text-muted-foreground">You haven't saved a build yet.</p>
          <Link
            to="/builder"
            className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Open the builder
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {savedBuilds.map((saved) => {
            const build = deserialise(saved.selection);
            const score = scoreBuild(build);
            return (
              <li key={saved.id} className="panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-medium">{saved.name}</h2>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(saved.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteSaved(saved.id)}
                    aria-label={`Delete ${saved.name}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <dl className="num mt-3 space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <dt>Processor</dt>
                    <dd className="text-foreground">{build.cpu?.model ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Graphics</dt>
                    <dd className="text-foreground">{build.gpu?.model ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Score</dt>
                    <dd className="text-primary">{score.total}/100</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Price</dt>
                    <dd className="text-foreground">{formatPrice(buildTotalPrice(build))}</dd>
                  </div>
                </dl>
                <button
                  onClick={() => {
                    loadSelection(saved.selection);
                    navigate({ to: "/builder" });
                  }}
                  className="mt-3 w-full rounded-md border border-primary/60 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
                >
                  Load into builder
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
