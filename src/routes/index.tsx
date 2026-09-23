import { createFileRoute, Link } from "@tanstack/react-router";
import { Cpu, Gauge, LayoutGrid, Plug, Ruler, Zap } from "lucide-react";
import { catalogue } from "@/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PCForge — Custom PC Builder & Compatibility Checker" },
      {
        name: "description",
        content:
          "Configure a custom PC part by part and get live compatibility checks, power headroom, estimated frame rates, connectivity details and a final build score.",
      },
      { property: "og:title", content: "PCForge — Custom PC Builder & Compatibility Checker" },
      {
        property: "og:description",
        content:
          "Live compatibility, power, thermal and performance analysis for every part you pick.",
      },
    ],
  }),
  component: Home,
});

const features = [
  {
    icon: Cpu,
    title: "Compatibility engine",
    text: "Socket, memory generation, slot counts and form factor are checked on every change, with the exact reason shown.",
  },
  {
    icon: Zap,
    title: "Power & PSU headroom",
    text: "Per-component wattage adds up to a calculated system load, transient peak and remaining headroom.",
  },
  {
    icon: Ruler,
    title: "Physical fit",
    text: "Graphics card length, cooler height and radiator size are measured against the case clearances.",
  },
  {
    icon: Plug,
    title: "Connectivity read-out",
    text: "USB counts, Wi-Fi and Bluetooth versions, Ethernet speed, video outputs and fan headers.",
  },
  {
    icon: Gauge,
    title: "Performance estimates",
    text: "Frame rates across nine games at your resolution, quality, upscaling and ray-tracing settings.",
  },
  {
    icon: LayoutGrid,
    title: "Expansion & score",
    text: "Remaining M.2, SATA, RAM and PCIe slots feed a weighted score out of 100.",
  },
];

function Home() {
  const totalParts = Object.values(catalogue).reduce((sum, list) => sum + list.length, 0);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border">
        <div className="grid-backdrop absolute inset-0 opacity-70" />
        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center">
          <p className="label-caps">Custom PC builder · compatibility · live analysis</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Build a PC that is <span className="text-primary">provably</span> compatible
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Pick a processor, board, memory, graphics card, cooling, storage, power supply and case. PCForge
            re-runs the full technical analysis after every click — fit, power, thermals, connectivity,
            expansion room and estimated frame rates.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/builder"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Start building
            </Link>
            <Link
              to="/parts"
              className="rounded-md border border-border px-5 py-2.5 text-sm text-muted-foreground hover:text-foreground"
            >
              Browse {totalParts} components
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="panel p-5">
              <f.icon className="size-5 text-primary" />
              <h2 className="mt-3 font-display text-base font-semibold tracking-tight">{f.title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-surface/40">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Questions your build answers instantly
          </h2>
          <ul className="num mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {[
              "Will my graphics card fit this case?",
              "Is my power supply enough, and how much headroom is left?",
              "Does my cooler clear the side panel?",
              "How many M.2 and RAM slots stay free?",
              "Does my motherboard have Wi-Fi 7?",
              "How many USB ports do I get?",
              "What frame rate should I expect at 1440p?",
              "What is my final build score out of 100?",
            ].map((q) => (
              <li key={q} className="flex gap-2">
                <span className="text-primary">✓</span> {q}
              </li>
            ))}
          </ul>
          <Link
            to="/builder"
            className="mt-7 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Open the builder
          </Link>
        </div>
      </section>
    </div>
  );
}
