import type { Build } from "@/data/types";
import {
  games,
  qualityScaling,
  resolutionScaling,
  upscalingScaling,
  type QualityKey,
  type ResolutionKey,
  type UpscalingKey,
} from "@/data/games";

export interface FpsSettings {
  resolution: ResolutionKey;
  quality: QualityKey;
  rayTracing: boolean;
  upscaling: UpscalingKey;
}

export interface FpsRow {
  id: string;
  name: string;
  fps: number;
  limitedBy: "GPU" | "CPU";
  rtApplied: boolean;
}

export function estimateFps(build: Build, settings: FpsSettings): FpsRow[] {
  const { gpu, cpu } = build;
  if (!gpu || !cpu) return [];

  const upscaleFactor =
    settings.upscaling === "Native" || gpu.upscaling.includes(settings.upscaling as never)
      ? upscalingScaling[settings.upscaling]
      : 1;

  return games.map((game) => {
    let fps =
      game.reference1080pUltra *
      (gpu.benchmarks.rasterIndex / 100) *
      resolutionScaling[settings.resolution] *
      qualityScaling[settings.quality];

    const rtApplied = settings.rayTracing && game.rayTracing && gpu.rayTracing;
    if (rtApplied) fps *= game.rtMultiplier / gpu.benchmarks.rtPenalty * 0.72;
    fps *= upscaleFactor;

    const cpuCeiling =
      game.cpuCeiling * (cpu.benchmarks.gamingIndex / 100) * (settings.resolution === "1080p" ? 1 : 1.05);

    const limitedBy: FpsRow["limitedBy"] = fps > cpuCeiling ? "CPU" : "GPU";
    const blended = 1 / (game.gpuWeight / fps + (1 - game.gpuWeight) / cpuCeiling);

    return {
      id: game.id,
      name: game.name,
      fps: Math.max(8, Math.round(blended)),
      limitedBy,
      rtApplied,
    };
  });
}

export interface ScoreBreakdown {
  performance: number;
  compatibility: number;
  power: number;
  thermals: number;
  expansion: number;
  value: number;
  upgradeability: number;
  total: number;
}

export interface RatingsOut {
  gaming: number;
  productivity: number;
}

export function estimateRatings(build: Build): RatingsOut {
  const raster = build.gpu?.benchmarks.rasterIndex ?? 0;
  const cpuGaming = build.cpu?.benchmarks.gamingIndex ?? 0;
  const multi = build.cpu?.benchmarks.cinebench24Multi ?? 0;
  const gaming = Math.min(10, (raster / 150) * 7 + (cpuGaming / 100) * 3);
  const productivity = Math.min(10, (multi / 2400) * 7 + (raster / 150) * 3);
  return { gaming: Number(gaming.toFixed(1)), productivity: Number(productivity.toFixed(1)) };
}
