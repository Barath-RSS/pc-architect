import { Check, Plus, X } from "lucide-react";
import type {
  Build,
  CaseFan,
  CategoryId,
  Cooler,
  CPU,
  GPU,
  Motherboard,
  PCCase,
  PSU,
  RAMKit,
  Storage,
} from "@/data/types";
import { catalogue, categoryMeta } from "@/data";
import { formatPrice } from "@/lib/buildStore";
import { cn } from "@/lib/utils";

type AnyPart = { id: string; brand: string; model: string; price: number };

export function partSummary(category: CategoryId, part: unknown): string[] {
  switch (category) {
    case "cpu": {
      const p = part as CPU;
      return [
        `${p.socket} · ${p.cores}C/${p.threads}T`,
        `${p.baseClock}–${p.boostClock} GHz · ${p.power_watts}W est.`,
        `${p.ramGeneration} · PCIe ${p.pcieGeneration} · iGPU: ${p.igpu ?? "none"}`,
      ];
    }
    case "motherboard": {
      const p = part as Motherboard;
      return [
        `${p.socket} · ${p.chipset} · ${p.formFactor}`,
        `${p.ramType} ${p.ramSlots} slots to ${p.maxRamFrequency} MT/s · ${p.m2Slots} × M.2 · ${p.sataPorts} × SATA`,
        `${p.wifi ? p.wifiVersion : "No Wi-Fi"} · ${p.ethernet} · ${p.usb2 + p.usb3a + p.usbC} USB ports`,
      ];
    }
    case "ram": {
      const p = part as RAMKit;
      return [
        `${p.capacity}GB (${p.modules} × ${p.capacity / p.modules}GB) ${p.generation}`,
        `${p.frequency} MT/s · CL${p.casLatency} · ${p.voltage}V`,
        p.rgb ? "RGB lighting" : "No lighting",
      ];
    }
    case "gpu": {
      const p = part as GPU;
      return [
        `${p.vram}GB ${p.vramType} · ${p.lengthMm}mm · ${p.slots} slots`,
        `${p.power_watts}W est. · ${p.powerConnectors} · ${p.recommendedPsu}W PSU advised`,
        `${p.rayTracing ? "Ray tracing" : "No RT"} · ${p.upscaling.join("/")}${p.frameGeneration ? " · Frame gen" : ""}`,
      ];
    }
    case "cooler": {
      const p = part as Cooler;
      return [
        p.type === "AIO" ? `${p.radiatorSize}mm radiator AIO` : `${p.heightMm}mm tall air cooler`,
        `Rated ${p.tdpRating}W · ${p.fans} fan(s) · ${p.noiseDb} dBA`,
        `Sockets: ${p.sockets.join(", ")}`,
      ];
    }
    case "storage": {
      const p = part as Storage;
      return [
        `${p.capacity}GB ${p.type}`,
        `${p.readSpeed} / ${p.writeSpeed} MB/s read/write`,
        `${p.interface} · uses a ${p.slot} slot`,
      ];
    }
    case "psu": {
      const p = part as PSU;
      return [
        `${p.wattage}W · ${p.plusRating}`,
        `${p.atxVersion} · ${p.modular}`,
        `${p.pcieConnectors} PCIe · ${p.hpwr ? "12V-2x6 native" : "no 12V-2x6"} · ${p.sataConnectors} SATA`,
      ];
    }
    case "case": {
      const p = part as PCCase;
      return [
        `Fits ${p.formFactors.join(", ")}`,
        `GPU to ${p.maxGpuLength}mm · cooler to ${p.maxCoolerHeight}mm`,
        `${p.includedFans}/${p.fanMounts} fans · ${p.frontUsbA} USB-A, ${p.frontUsbC} USB-C · ${p.sidePanel}`,
      ];
    }
    case "fans": {
      const p = part as CaseFan;
      return [
        `${p.quantity} × ${p.sizeMm}mm`,
        `${p.airflowCfm} CFM · ${p.rpm} RPM · ${p.noiseDb} dBA`,
        p.rgb ? "ARGB lighting" : "No lighting",
      ];
    }
    default:
      return [];
  }
}

export function PartPicker({
  category,
  build,
  onSelect,
  onToggleStorage,
}: {
  category: CategoryId;
  build: Build;
  onSelect: (category: CategoryId, id: string | null) => void;
  onToggleStorage: (id: string) => void;
}) {
  const meta = categoryMeta.find((m) => m.id === category)!;
  const parts = catalogue[category] as ReadonlyArray<AnyPart>;

  const isSelected = (id: string) =>
    category === "storage"
      ? build.storage.some((s) => s.id === id)
      : (build[category as Exclude<CategoryId, "storage">]?.id ?? null) === id;

  return (
    <div>
      <div className="mb-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">{meta.label}</h2>
        <p className="text-xs text-muted-foreground">{meta.description}</p>
        {category === "storage" && (
          <p className="mt-1 text-xs text-primary">Multiple drives can be added — slots are checked against the board.</p>
        )}
      </div>

      <div className="grid gap-2">
        {parts.map((part) => {
          const selected = isSelected(part.id);
          return (
            <button
              key={part.id}
              onClick={() =>
                category === "storage"
                  ? onToggleStorage(part.id)
                  : onSelect(category, selected ? null : part.id)
              }
              className={cn(
                "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                selected
                  ? "border-primary bg-primary/10"
                  : "border-border bg-surface hover:border-primary/50 hover:bg-surface-raised",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
                )}
              >
                {selected ? <Check className="size-3" /> : <Plus className="size-3" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">
                    <span className="text-muted-foreground">{part.brand}</span> {part.model}
                  </span>
                  <span className="num text-sm text-primary">{formatPrice(part.price)}</span>
                </span>
                <span className="num mt-1 block space-y-0.5 text-[11px] text-muted-foreground">
                  {partSummary(category, part).map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {category !== "storage" && build[category as Exclude<CategoryId, "storage">] && (
        <button
          onClick={() => onSelect(category, null)}
          className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive"
        >
          <X className="size-3.5" /> Clear selection
        </button>
      )}
    </div>
  );
}
