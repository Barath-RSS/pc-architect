import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Gauge,
  XCircle,
  Zap,
} from "lucide-react";
import type { Build } from "@/data/types";
import { expansionReport, runAllChecks, type CheckResult } from "@/lib/compatibilityEngine";
import { calculatePSUHeadroom, calculateSystemPower, recommendPSU } from "@/lib/powerEngine";
import { buildTotalPrice, scoreBuild, smartWarnings } from "@/lib/scoreEngine";
import { estimateFps, estimateRatings, type FpsSettings } from "@/lib/benchmarkEngine";
import type { QualityKey, ResolutionKey, UpscalingKey } from "@/data/games";
import { StatBar } from "@/components/StatBar";
import { PCVisual } from "@/components/PCVisual";
import { formatPrice } from "@/lib/buildStore";
import { cn } from "@/lib/utils";

const statusIcon = (status: CheckResult["status"]) => {
  if (status === "compatible") return <CheckCircle2 className="size-4 shrink-0 text-success" />;
  if (status === "warning") return <AlertTriangle className="size-4 shrink-0 text-warning" />;
  if (status === "incompatible") return <XCircle className="size-4 shrink-0 text-destructive" />;
  return <CircleDashed className="size-4 shrink-0 text-muted-foreground" />;
};

function Panel({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("panel p-4", className)}>
      <header className="mb-3">
        <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

export function LiveAnalyzer({ build }: { build: Build }) {
  const [settings, setSettings] = useState<FpsSettings>({
    resolution: "1440p",
    quality: "Ultra",
    rayTracing: false,
    upscaling: "Native",
  });

  const checks = runAllChecks(build);
  const score = scoreBuild(build, checks);
  const power = calculateSystemPower(build);
  const headroom = calculatePSUHeadroom(build);
  const psuAdvice = recommendPSU(build);
  const expansion = expansionReport(build);
  const warnings = smartWarnings(build);
  const fps = estimateFps(build, settings);
  const ratings = estimateRatings(build);
  const price = buildTotalPrice(build);
  const mb = build.motherboard;

  const errors = checks.filter((c) => c.status === "incompatible").length;
  const warns = checks.filter((c) => c.status === "warning").length;
  const avgFps = fps.length ? Math.round(fps.reduce((s, f) => s + f.fps, 0) / fps.length) : 0;

  const headroomTone =
    headroom.status === "insufficient"
      ? "destructive"
      : headroom.status === "low"
        ? "warning"
        : "success";

  return (
    <div className="space-y-4">
      {/* Final score */}
      <section className="panel relative overflow-hidden p-5">
        <div className="grid-backdrop pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-caps">Final build score</p>
            <p className="num font-display text-5xl font-semibold leading-none text-primary">
              {score.total}
              <span className="text-lg text-muted-foreground">/100</span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {errors > 0
                ? `${errors} blocking issue${errors === 1 ? "" : "s"} to resolve`
                : warns > 0
                  ? `No blocking issues · ${warns} caution${warns === 1 ? "" : "s"}`
                  : "Fully compatible configuration"}
            </p>
          </div>
          <div className="text-right">
            <p className="label-caps">Total price</p>
            <p className="num font-display text-2xl font-semibold">{formatPrice(price)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Gaming {ratings.gaming}/10 · Productivity {ratings.productivity}/10
            </p>
          </div>
        </div>
        <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
          <StatBar label="Performance" value={score.performance} />
          <StatBar label="Compatibility" value={score.compatibility} tone="success" />
          <StatBar label="Power" value={score.power} tone="info" />
          <StatBar label="Thermals" value={score.thermals} tone="accent" />
          <StatBar label="Expansion" value={score.expansion} tone="info" />
          <StatBar label="Value" value={score.value} tone="accent" />
          <StatBar label="Upgradeability" value={score.upgradeability} tone="primary" />
        </div>
      </section>

      {/* Compatibility */}
      <Panel title="Compatibility checks" subtitle="Every rule re-evaluates as you change parts.">
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={`${c.category}-${c.label}`} className="rounded-md border border-border/70 bg-background/40 p-3">
              <div className="flex items-start gap-2">
                {statusIcon(c.status)}
                <div className="min-w-0">
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.message}</p>
                  {c.details.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5">
                      {c.details.map((d) => (
                        <li key={d} className="num text-[11px] text-muted-foreground/90">
                          · {d}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      {/* Power */}
      <Panel
        title="Power draw & PSU headroom"
        subtitle={`Estimated steady load ${power.total}W · transient peak ${power.peak}W`}
      >
        <div className="space-y-2">
          {power.breakdown.map((b) => (
            <div key={b.label} className="flex items-center gap-3">
              <span className="w-32 shrink-0 text-xs text-muted-foreground">{b.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/70"
                  style={{ width: `${power.total ? (b.watts / power.total) * 100 : 0}%` }}
                />
              </div>
              <span className="num w-14 text-right text-xs">{b.watts}W</span>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-md border border-border/70 bg-background/40 p-3">
          <div className="flex items-center gap-2">
            <Zap
              className={cn(
                "size-4",
                headroomTone === "destructive"
                  ? "text-destructive"
                  : headroomTone === "warning"
                    ? "text-warning"
                    : "text-success",
              )}
            />
            <p className="text-sm font-medium">{headroom.title}</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{headroom.message}</p>
          {build.psu && (
            <div className="mt-3 space-y-2">
              <StatBar
                label="PSU capacity used"
                value={headroom.usedPercent}
                suffix="%"
                tone={headroomTone as "success" | "warning" | "destructive"}
              />
              <div className="num grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="label-caps">Load</p>
                  {headroom.systemWatts}W
                </div>
                <div>
                  <p className="label-caps">PSU</p>
                  {headroom.psuWatts}W
                </div>
                <div>
                  <p className="label-caps">Headroom</p>
                  {headroom.headroomWatts}W ({headroom.headroomPercent.toFixed(0)}%)
                </div>
              </div>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Minimum {psuAdvice.minimum}W · Recommended {psuAdvice.recommended}W · Upgrade-ready{" "}
            {psuAdvice.future}W
          </p>
        </div>
      </Panel>

      {/* Gaming performance */}
      <Panel title="Estimated gaming performance" subtitle="Blended CPU/GPU frame-rate model across nine titles.">
        <div className="flex flex-wrap gap-2">
          {(["1080p", "1440p", "4K"] as ResolutionKey[]).map((r) => (
            <button
              key={r}
              onClick={() => setSettings((s) => ({ ...s, resolution: r }))}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs transition-colors",
                settings.resolution === r
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {r}
            </button>
          ))}
          <span className="mx-1 w-px bg-border" />
          {(["Low", "Medium", "High", "Ultra"] as QualityKey[]).map((q) => (
            <button
              key={q}
              onClick={() => setSettings((s) => ({ ...s, quality: q }))}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs transition-colors",
                settings.quality === q
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {q}
            </button>
          ))}
          <span className="mx-1 w-px bg-border" />
          {(["Native", "DLSS", "FSR", "XeSS"] as UpscalingKey[]).map((u) => (
            <button
              key={u}
              onClick={() => setSettings((s) => ({ ...s, upscaling: u }))}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs transition-colors",
                settings.upscaling === u
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {u}
            </button>
          ))}
          <button
            onClick={() => setSettings((s) => ({ ...s, rayTracing: !s.rayTracing }))}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs transition-colors",
              settings.rayTracing
                ? "border-accent bg-accent/15 text-accent"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Ray tracing {settings.rayTracing ? "on" : "off"}
          </button>
        </div>

        {fps.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Select a processor and graphics card to estimate frame rates.
          </p>
        ) : (
          <>
            <p className="num mt-4 text-sm">
              Average <span className="text-2xl font-semibold text-primary">{avgFps}</span> FPS at{" "}
              {settings.resolution} {settings.quality}
              {settings.upscaling !== "Native" ? ` · ${settings.upscaling}` : ""}
            </p>
            <ul className="mt-3 space-y-1.5">
              {fps.map((row) => (
                <li key={row.id} className="flex items-center gap-3">
                  <span className="w-44 shrink-0 truncate text-xs">{row.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", row.fps >= 120 ? "bg-success" : row.fps >= 60 ? "bg-primary" : "bg-warning")}
                      style={{ width: `${Math.min(100, (row.fps / 300) * 100)}%` }}
                    />
                  </div>
                  <span className="num w-20 text-right text-xs">
                    {row.fps} fps
                    <span className="ml-1 text-[10px] text-muted-foreground">{row.limitedBy}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {/* Benchmarks */}
      <Panel title="Benchmark estimates" subtitle="Synthetic scores from the selected processor and graphics card.">
        <div className="grid gap-3 sm:grid-cols-2">
          {build.cpu ? (
            <div className="rounded-md border border-border/70 p-3">
              <p className="label-caps">{build.cpu.model}</p>
              <dl className="num mt-2 space-y-1 text-xs">
                <div className="flex justify-between"><dt className="text-muted-foreground">Cinebench 2024 single</dt><dd>{build.cpu.benchmarks.cinebench24Single}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Cinebench 2024 multi</dt><dd>{build.cpu.benchmarks.cinebench24Multi}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Geekbench 6 single</dt><dd>{build.cpu.benchmarks.geekbench6Single}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Geekbench 6 multi</dt><dd>{build.cpu.benchmarks.geekbench6Multi}</dd></div>
              </dl>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No processor selected.</p>
          )}
          {build.gpu ? (
            <div className="rounded-md border border-border/70 p-3">
              <p className="label-caps">{build.gpu.model}</p>
              <dl className="num mt-2 space-y-1 text-xs">
                <div className="flex justify-between"><dt className="text-muted-foreground">3DMark Time Spy</dt><dd>{build.gpu.benchmarks.timeSpy}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Steel Nomad</dt><dd>{build.gpu.benchmarks.steelNomad}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Superposition</dt><dd>{build.gpu.benchmarks.superposition}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Raster index</dt><dd>{build.gpu.benchmarks.rasterIndex}</dd></div>
              </dl>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No graphics card selected.</p>
          )}
        </div>
      </Panel>

      {/* Connectivity */}
      <Panel title="Motherboard connectivity" subtitle="Ports and wireless features of the selected board.">
        {mb ? (
          <div className="num grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-3">
            <Spec label="Chipset" value={mb.chipset} />
            <Spec label="Form factor" value={mb.formFactor} />
            <Spec label="Wi-Fi" value={mb.wifi ? (mb.wifiVersion ?? "Yes") : "None"} />
            <Spec label="Bluetooth" value={mb.bluetooth ? (mb.bluetoothVersion ?? "Yes") : "None"} />
            <Spec label="Ethernet" value={mb.ethernet} />
            <Spec label="USB total" value={`${mb.usb2 + mb.usb3a + mb.usbC}`} />
            <Spec label="USB 2.0" value={`${mb.usb2}`} />
            <Spec label="USB 3.x Type-A" value={`${mb.usb3a}`} />
            <Spec label="USB Type-C" value={`${mb.usbC}${mb.usbCGeneration ? ` (${mb.usbCGeneration})` : ""}`} />
            <Spec label="HDMI / DisplayPort" value={`${mb.hdmi} / ${mb.displayPort}`} />
            <Spec label="Audio jacks" value={`${mb.audioPorts}${mb.opticalAudio ? " + optical" : ""}`} />
            <Spec label="BIOS flashback" value={mb.biosFlashback ? "Yes" : "No"} />
            <Spec label="ARGB / RGB headers" value={`${mb.argbHeaders} / ${mb.rgbHeaders}`} />
            <Spec label="Fan headers" value={`${mb.fanHeaders}`} />
            <Spec label="Memory support" value={`${mb.ramType} up to ${mb.maxRamFrequency} MT/s`} />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Select a motherboard to see its connectivity.</p>
        )}
      </Panel>

      {/* Expansion */}
      <Panel title="Expansion & upgrade room" subtitle="What is left free after this configuration.">
        {expansion ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <SlotRow label="M.2 slots" used={expansion.m2.used} total={expansion.m2.total} />
            <SlotRow label="SATA ports" used={expansion.sata.used} total={expansion.sata.total} />
            <SlotRow label="RAM slots" used={expansion.ram.used} total={expansion.ram.total} />
            <SlotRow label="PCIe x16" used={expansion.pcieX16.used} total={expansion.pcieX16.total} />
            <SlotRow label="PCIe small" used={expansion.pcieSmall.used} total={expansion.pcieSmall.total} />
            <SlotRow label="Fan headers" used={expansion.fanHeaders.used} total={expansion.fanHeaders.total} />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Select a motherboard to see expansion room.</p>
        )}
      </Panel>

      {/* Smart warnings */}
      <Panel title="Smart insights" subtitle="Plain-language read-out of this configuration.">
        {warnings.length === 0 ? (
          <p className="text-xs text-muted-foreground">Add parts to generate insights.</p>
        ) : (
          <ul className="space-y-1.5">
            {warnings.map((w) => (
              <li key={w.text} className="flex items-start gap-2 text-xs">
                {w.tone === "critical" ? (
                  <XCircle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                ) : w.tone === "caution" ? (
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
                ) : (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                )}
                <span className="text-muted-foreground">{w.text}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* Visual */}
      <Panel title="Finished PC preview" subtitle="Drawn to the real clearances of the selected case.">
        <PCVisual build={build} />
      </Panel>

      <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
        <Gauge className="size-3.5" /> All figures are calculated estimates from published specifications, not
        measured results.
      </p>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className="text-foreground">{value}</p>
    </div>
  );
}

function SlotRow({ label, used, total }: { label: string; used: number; total: number }) {
  const free = Math.max(0, total - used);
  return (
    <div className="rounded-md border border-border/70 p-3">
      <div className="flex items-baseline justify-between">
        <span className="label-caps">{label}</span>
        <span className="num text-xs">
          {used}/{total} used
        </span>
      </div>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={cn("h-1.5 flex-1 rounded-full", i < used ? "bg-primary" : "bg-muted")}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">{free} remaining</p>
    </div>
  );
}
