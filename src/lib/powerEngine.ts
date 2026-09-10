import type { Build, PSU } from "@/data/types";
import { psus } from "@/data/psus";

export const SYSTEM_OVERHEAD_WATTS = 20;
export const BASE_FAN_WATTS = 3;

export function calculateCPU(build: Build): number {
  return build.cpu?.power_watts ?? 0;
}

export function calculateGPU(build: Build): number {
  return build.gpu?.power_watts ?? 0;
}

export function calculateMotherboard(build: Build): number {
  return build.motherboard?.power_watts ?? 0;
}

export function calculateRAM(build: Build): number {
  return build.ram?.power_watts ?? 0;
}

export function calculateStorage(build: Build): number {
  return build.storage.reduce((sum, s) => sum + s.power_watts, 0);
}

export function calculateCooling(build: Build): number {
  const cooler = build.cooler?.power_watts ?? 0;
  const extraFans = build.fans ? build.fans.power_watts : 0;
  const caseFans = (build.case?.includedFans ?? 0) * BASE_FAN_WATTS;
  return cooler + extraFans + caseFans;
}

export interface PowerBreakdownItem {
  label: string;
  watts: number;
}

export interface PowerResult {
  breakdown: PowerBreakdownItem[];
  total: number;
  peak: number;
}

export function calculateSystemPower(build: Build): PowerResult {
  const breakdown: PowerBreakdownItem[] = [
    { label: "CPU", watts: calculateCPU(build) },
    { label: "GPU", watts: calculateGPU(build) },
    { label: "Motherboard", watts: calculateMotherboard(build) },
    { label: "Memory", watts: calculateRAM(build) },
    { label: "Storage", watts: calculateStorage(build) },
    { label: "Cooling & fans", watts: calculateCooling(build) },
    { label: "System overhead", watts: SYSTEM_OVERHEAD_WATTS },
  ];
  const total = breakdown.reduce((s, b) => s + b.watts, 0);
  // Transient spikes: GPUs can briefly draw well above steady-state board power.
  const transient = build.gpu ? Math.round((build.gpu.maxBoardPower - build.gpu.power_watts) * 1.6) : 0;
  return { breakdown, total, peak: total + transient };
}

export type PSUStatus = "none" | "insufficient" | "low" | "good" | "excellent";

export interface HeadroomResult {
  status: PSUStatus;
  title: string;
  message: string;
  systemWatts: number;
  psuWatts: number;
  headroomWatts: number;
  headroomPercent: number;
  usedPercent: number;
  deficitWatts: number;
}

export function calculatePSUHeadroom(build: Build): HeadroomResult {
  const { total } = calculateSystemPower(build);
  const psuWatts = build.psu?.wattage ?? 0;
  const headroomWatts = psuWatts - total;
  const headroomPercent = psuWatts > 0 ? (headroomWatts / psuWatts) * 100 : 0;
  const usedPercent = psuWatts > 0 ? Math.min(100, (total / psuWatts) * 100) : 0;

  if (!build.psu) {
    return {
      status: "none",
      title: "No power supply selected",
      message: `This configuration is estimated to draw ${total}W. Select a PSU to check headroom.`,
      systemWatts: total,
      psuWatts: 0,
      headroomWatts: 0,
      headroomPercent: 0,
      usedPercent: 0,
      deficitWatts: 0,
    };
  }

  if (headroomWatts < 0) {
    return {
      status: "insufficient",
      title: "Insufficient power",
      message: "Your selected PSU cannot provide enough power for this configuration.",
      systemWatts: total,
      psuWatts,
      headroomWatts,
      headroomPercent,
      usedPercent,
      deficitWatts: Math.abs(headroomWatts),
    };
  }

  if (headroomPercent < 12) {
    return {
      status: "low",
      title: "Low power headroom",
      message:
        "This PSU can technically power the system, but the available headroom is very low for transient GPU spikes.",
      systemWatts: total,
      psuWatts,
      headroomWatts,
      headroomPercent,
      usedPercent,
      deficitWatts: 0,
    };
  }

  if (headroomPercent < 30) {
    return {
      status: "good",
      title: "Good PSU headroom",
      message: `Your PSU provides ${headroomWatts}W of additional capacity beyond the calculated load.`,
      systemWatts: total,
      psuWatts,
      headroomWatts,
      headroomPercent,
      usedPercent,
      deficitWatts: 0,
    };
  }

  return {
    status: "excellent",
    title: "Excellent headroom",
    message:
      "Your system has substantial power headroom for transient loads and future upgrades.",
    systemWatts: total,
    psuWatts,
    headroomWatts,
    headroomPercent,
    usedPercent,
    deficitWatts: 0,
  };
}

export interface PSURecommendation {
  minimum: number;
  recommended: number;
  future: number;
  headline: string;
  options: PSU[];
}

const roundToTier = (watts: number) => {
  const tiers = [450, 550, 650, 750, 850, 1000, 1200, 1500];
  return tiers.find((t) => t >= watts) ?? 1500;
};

export function recommendPSU(build: Build): PSURecommendation {
  const { total } = calculateSystemPower(build);
  const minimum = roundToTier(Math.ceil(total * 1.1));
  const recommended = roundToTier(Math.ceil(total * 1.35));
  const future = roundToTier(Math.ceil(total * 1.65));
  const options = psus
    .filter((p) => p.wattage >= minimum)
    .sort((a, b) => a.wattage - b.wattage)
    .slice(0, 4);
  return {
    minimum,
    recommended,
    future,
    headline: `Recommended PSU: ${recommended}W 80+ Gold`,
    options,
  };
}
