import type { Build } from "@/data/types";

/**
 * Proportional schematic of the assembled PC. Sizes are derived from the real
 * case clearance figures and part dimensions so the drawing reflects the build.
 */
export function PCVisual({ build }: { build: Build }) {
  const pcCase = build.case;
  const W = 300;
  const H = 420;

  if (!pcCase) {
    return (
      <div className="flex h-[420px] items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
        Select a case to preview the finished PC
      </div>
    );
  }

  const innerX = 34;
  const innerY = 26;
  const innerW = W - innerX - 20;
  const innerH = H - innerY - 26;

  const mbHeights: Record<string, number> = {
    "E-ATX": 1,
    ATX: 0.92,
    "Micro-ATX": 0.74,
    "Mini-ITX": 0.55,
  };
  const mbScale = build.motherboard ? (mbHeights[build.motherboard.formFactor] ?? 0.9) : 0.9;
  const mbW = innerW * 0.78;
  const mbH = innerH * 0.62 * mbScale;

  const gpuRatio = build.gpu ? Math.min(1, build.gpu.lengthMm / pcCase.maxGpuLength) : 0;
  const gpuW = mbW * 0.98 * gpuRatio;
  const gpuY = innerY + mbH * 0.62;

  const coolerRatio =
    build.cooler?.type === "Air" && build.cooler.heightMm
      ? Math.min(1, build.cooler.heightMm / pcCase.maxCoolerHeight)
      : 0.55;
  const coolerSize = 46 * (0.7 + coolerRatio * 0.5);

  const fanCount = Math.min(3, pcCase.includedFans + (build.fans?.quantity ?? 0));

  return (
    <div className="rounded-lg border border-border bg-background/60 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-[420px] w-full" role="img" aria-label="Build preview">
        <defs>
          <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* chassis */}
        <rect x="8" y="8" width={W - 16} height={H - 16} rx="10" fill="var(--color-surface-raised)" stroke="var(--color-border)" />
        <rect x={innerX - 14} y={innerY - 10} width={innerW + 24} height={innerH + 18} rx="6" fill="url(#glass)" stroke="var(--color-border)" />

        {/* front intake fans */}
        {Array.from({ length: fanCount }).map((_, i) => (
          <g key={i} transform={`translate(${innerX - 2} ${innerY + 14 + i * ((innerH - 30) / Math.max(1, fanCount))})`}>
            <circle r="11" cx="0" cy="11" fill="none" stroke="var(--color-primary)" strokeOpacity="0.55" />
            <circle r="3" cx="0" cy="11" fill="var(--color-primary)" fillOpacity="0.6" />
          </g>
        ))}

        {/* motherboard */}
        <rect
          x={innerX + 16}
          y={innerY}
          width={mbW}
          height={mbH}
          rx="4"
          fill="var(--color-surface)"
          stroke="var(--color-primary)"
          strokeOpacity="0.4"
        />
        <text x={innerX + 22} y={innerY + 13} fontSize="7" fill="var(--color-muted-foreground)">
          {build.motherboard ? `${build.motherboard.model} · ${build.motherboard.formFactor}` : "No motherboard"}
        </text>

        {/* cpu + cooler */}
        <rect x={innerX + 42} y={innerY + 26} width={coolerSize} height={coolerSize} rx="3" fill="var(--color-secondary)" stroke="var(--color-border)" />
        <text x={innerX + 42} y={innerY + 26 + coolerSize + 9} fontSize="6.5" fill="var(--color-muted-foreground)">
          {build.cooler ? build.cooler.type : "No cooler"}
        </text>

        {/* ram sticks */}
        {Array.from({ length: build.motherboard?.ramSlots ?? 4 }).map((_, i) => {
          const filled = i < (build.ram?.modules ?? 0);
          return (
            <rect
              key={i}
              x={innerX + 42 + coolerSize + 14 + i * 9}
              y={innerY + 22}
              width="5"
              height={mbH * 0.42}
              rx="1.5"
              fill={filled ? "var(--color-accent)" : "var(--color-muted)"}
              fillOpacity={filled ? 0.85 : 0.45}
            />
          );
        })}

        {/* gpu */}
        {build.gpu && (
          <>
            <rect
              x={innerX + 16}
              y={gpuY}
              width={gpuW}
              height={build.gpu.slots * 11}
              rx="3"
              fill="var(--color-secondary)"
              stroke="var(--color-primary)"
              strokeOpacity="0.5"
            />
            <text x={innerX + 20} y={gpuY + 12} fontSize="6.5" fill="var(--color-foreground)">
              {build.gpu.model}
            </text>
          </>
        )}

        {/* psu shroud */}
        <rect
          x={innerX - 8}
          y={H - 74}
          width={innerW + 18}
          height="44"
          rx="4"
          fill="var(--color-surface)"
          stroke="var(--color-border)"
        />
        <text x={innerX - 2} y={H - 48} fontSize="7.5" fill="var(--color-muted-foreground)">
          {build.psu ? `${build.psu.wattage}W ${build.psu.plusRating}` : "No power supply"}
        </text>

        {/* storage bay */}
        {build.storage.map((s, i) => (
          <rect
            key={s.id}
            x={W - 30}
            y={innerY + 10 + i * 16}
            width="14"
            height="11"
            rx="2"
            fill="var(--color-info)"
            fillOpacity="0.55"
          />
        ))}
      </svg>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {pcCase.model} · {pcCase.dimensions} · {pcCase.sidePanel}
      </p>
    </div>
  );
}
