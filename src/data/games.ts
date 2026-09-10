export interface GameReference {
  id: string;
  name: string;
  /** GPU-bound weight: how much the GPU dominates the frame time (0-1). */
  gpuWeight: number;
  /** FPS achieved at 1080p Ultra by a reference GPU with rasterIndex = 100. */
  reference1080pUltra: number;
  /** CPU ceiling in FPS for a reference CPU with gamingIndex = 100. */
  cpuCeiling: number;
  rayTracing: boolean;
  /** Extra cost when ray tracing is enabled (multiplier applied to FPS). */
  rtMultiplier: number;
}

export const games: GameReference[] = [
  { id: "cyberpunk", name: "Cyberpunk 2077", gpuWeight: 0.85, reference1080pUltra: 165, cpuCeiling: 210, rayTracing: true, rtMultiplier: 0.45 },
  { id: "gtav", name: "GTA V", gpuWeight: 0.6, reference1080pUltra: 300, cpuCeiling: 220, rayTracing: false, rtMultiplier: 1 },
  { id: "rdr2", name: "Red Dead Redemption 2", gpuWeight: 0.82, reference1080pUltra: 175, cpuCeiling: 200, rayTracing: false, rtMultiplier: 1 },
  { id: "forza", name: "Forza Horizon 5", gpuWeight: 0.75, reference1080pUltra: 215, cpuCeiling: 240, rayTracing: true, rtMultiplier: 0.78 },
  { id: "cs2", name: "Counter-Strike 2", gpuWeight: 0.45, reference1080pUltra: 480, cpuCeiling: 520, rayTracing: false, rtMultiplier: 1 },
  { id: "valorant", name: "Valorant", gpuWeight: 0.35, reference1080pUltra: 620, cpuCeiling: 700, rayTracing: false, rtMultiplier: 1 },
  { id: "fortnite", name: "Fortnite", gpuWeight: 0.7, reference1080pUltra: 230, cpuCeiling: 280, rayTracing: true, rtMultiplier: 0.6 },
  { id: "cod", name: "Call of Duty: Black Ops 6", gpuWeight: 0.78, reference1080pUltra: 205, cpuCeiling: 260, rayTracing: false, rtMultiplier: 1 },
  { id: "hogwarts", name: "Hogwarts Legacy", gpuWeight: 0.8, reference1080pUltra: 150, cpuCeiling: 185, rayTracing: true, rtMultiplier: 0.55 },
];

export const resolutionScaling = {
  "1080p": 1,
  "1440p": 0.68,
  "4K": 0.4,
} as const;

export const qualityScaling = {
  Low: 1.75,
  Medium: 1.4,
  High: 1.15,
  Ultra: 1,
} as const;

export const upscalingScaling = {
  Native: 1,
  DLSS: 1.45,
  FSR: 1.38,
  XeSS: 1.32,
} as const;

export type ResolutionKey = keyof typeof resolutionScaling;
export type QualityKey = keyof typeof qualityScaling;
export type UpscalingKey = keyof typeof upscalingScaling;
