import type { Build } from "@/data/types";
import { runAllChecks, expansionReport, type CheckResult } from "./compatibilityEngine";
import { calculatePSUHeadroom, calculateSystemPower } from "./powerEngine";
import type { ScoreBreakdown } from "./benchmarkEngine";

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

export function buildTotalPrice(build: Build): number {
  return (
    (build.cpu?.price ?? 0) +
    (build.motherboard?.price ?? 0) +
    (build.ram?.price ?? 0) +
    (build.gpu?.price ?? 0) +
    (build.cooler?.price ?? 0) +
    build.storage.reduce((s, d) => s + d.price, 0) +
    (build.psu?.price ?? 0) +
    (build.case?.price ?? 0) +
    (build.fans?.price ?? 0)
  );
}

export function scoreBuild(build: Build, checks: CheckResult[] = runAllChecks(build)): ScoreBreakdown {
  const active = checks.filter((c) => c.status !== "pending");
  const errors = active.filter((c) => c.status === "incompatible").length;
  const warnings = active.filter((c) => c.status === "warning").length;
  const compatibility = active.length === 0 ? 0 : clamp(100 - errors * 34 - warnings * 9);

  const raster = build.gpu?.benchmarks.rasterIndex ?? 0;
  const cpuMulti = build.cpu?.benchmarks.cinebench24Multi ?? 0;
  const performance = clamp((raster / 150) * 62 + (cpuMulti / 2400) * 38);

  const headroom = calculatePSUHeadroom(build);
  const power = !build.psu
    ? 0
    : headroom.status === "insufficient"
      ? clamp(30 + headroom.headroomPercent)
      : clamp(60 + headroom.headroomPercent * 1.2);

  const coolerRating = build.cooler?.tdpRating ?? 0;
  const cpuWatts = build.cpu?.power_watts ?? 1;
  const airflow = build.case?.airflowScore ?? 0;
  const fanCount = (build.case?.includedFans ?? 0) + (build.fans?.quantity ?? 0);
  const thermals = clamp(
    (coolerRating ? Math.min(1.4, coolerRating / cpuWatts) / 1.4 : 0) * 55 +
      (airflow / 100) * 30 +
      Math.min(1, fanCount / 4) * 15,
  );

  const exp = expansionReport(build);
  const expansion = exp
    ? clamp(
        (exp.m2.available / Math.max(1, exp.m2.total)) * 30 +
          (exp.sata.available / Math.max(1, exp.sata.total)) * 20 +
          (exp.ram.available / Math.max(1, exp.ram.total)) * 30 +
          (exp.pcieX16.available / Math.max(1, exp.pcieX16.total)) * 10 +
          (exp.pcieSmall.available > 0 ? 10 : 0),
      )
    : 0;

  const price = buildTotalPrice(build);
  const perfPerRupee = price > 0 ? (performance / (price / 100000)) : 0;
  const value = clamp(perfPerRupee * 1.15);

  const upgradeability = clamp(
    expansion * 0.5 +
      (headroom.headroomPercent > 25 ? 25 : Math.max(0, headroom.headroomPercent)) +
      ((build.case?.maxGpuLength ?? 0) > 360 ? 15 : 5) +
      ((build.cpu?.pcieGeneration ?? 0) >= 5 ? 10 : 0),
  );

  const total = clamp(
    performance * 0.24 +
      compatibility * 0.24 +
      power * 0.14 +
      thermals * 0.12 +
      expansion * 0.1 +
      value * 0.08 +
      upgradeability * 0.08,
  );

  return { performance, compatibility, power, thermals, expansion, value, upgradeability, total };
}

export interface Warning {
  tone: "positive" | "caution" | "critical";
  text: string;
}

export function smartWarnings(build: Build): Warning[] {
  const out: Warning[] = [];
  const headroom = calculatePSUHeadroom(build);
  const { total, peak } = calculateSystemPower(build);

  if (build.gpu && build.case) {
    const clearance = build.case.maxGpuLength - build.gpu.lengthMm;
    if (clearance < 0) {
      out.push({
        tone: "critical",
        text: `Your GPU is ${build.gpu.lengthMm}mm but the case supports ${build.case.maxGpuLength}mm — it will not fit.`,
      });
    } else if (clearance < 15) {
      out.push({
        tone: "caution",
        text: `Your GPU is ${build.gpu.lengthMm}mm and the case supports ${build.case.maxGpuLength}mm. Only ${clearance}mm clearance remains.`,
      });
    } else {
      out.push({ tone: "positive", text: `GPU clearance is comfortable at ${clearance}mm spare.` });
    }
  }

  if (build.psu) {
    if (headroom.status === "insufficient") {
      out.push({
        tone: "critical",
        text: `Your ${build.psu.wattage}W PSU is ${headroom.deficitWatts}W short of the ${total}W calculated load.`,
      });
    } else if (headroom.headroomPercent < 12) {
      out.push({ tone: "caution", text: `Your PSU has only ${headroom.headroomPercent.toFixed(0)}% power headroom.` });
    } else {
      out.push({ tone: "positive", text: `Your PSU has ${headroom.headroomPercent.toFixed(0)}% available capacity.` });
    }
    if (build.gpu && peak > build.psu.wattage) {
      out.push({
        tone: "caution",
        text: `Estimated transient peak of ${peak}W exceeds the ${build.psu.wattage}W rating; an ATX 3.x unit is strongly advised.`,
      });
    }
  }

  const exp = expansionReport(build);
  if (exp) {
    if (exp.m2.available > 0) out.push({ tone: "positive", text: `You have ${exp.m2.available} unused M.2 slot${exp.m2.available === 1 ? "" : "s"}.` });
    else out.push({ tone: "caution", text: "Every M.2 slot is occupied — added drives must use SATA." });
    if (exp.ram.available === 0)
      out.push({
        tone: "caution",
        text: `All ${exp.ram.total} RAM slots are occupied. Future RAM upgrades will require replacing existing modules.`,
      });
    else out.push({ tone: "positive", text: `${exp.ram.available} RAM slot${exp.ram.available === 1 ? "" : "s"} free, up to ${exp.ram.maxCapacity}GB total.` });
  }

  if (build.motherboard?.wifiVersion) {
    out.push({ tone: "positive", text: `Your motherboard supports ${build.motherboard.wifiVersion}.` });
  } else if (build.motherboard) {
    out.push({ tone: "caution", text: "This motherboard has no onboard Wi-Fi — you will need Ethernet or an adapter." });
  }

  if (build.cooler && build.cpu && build.cooler.tdpRating < build.cpu.power_watts * 1.05) {
    out.push({
      tone: "caution",
      text: `${build.cooler.model} is rated for ${build.cooler.tdpRating}W but the CPU is estimated at ${build.cpu.power_watts}W — expect thermal throttling.`,
    });
  }

  return out;
}
