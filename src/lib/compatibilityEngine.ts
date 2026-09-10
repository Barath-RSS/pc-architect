import type { Build, CategoryId } from "@/data/types";
import { calculatePSUHeadroom } from "./powerEngine";

export type CheckStatus = "compatible" | "warning" | "incompatible" | "pending";
export type Severity = "success" | "warning" | "error" | "muted";

export interface CheckResult {
  category: CategoryId | "storage-slots";
  label: string;
  status: CheckStatus;
  severity: Severity;
  message: string;
  details: string[];
}

const pending = (category: CheckResult["category"], label: string, message: string): CheckResult => ({
  category,
  label,
  status: "pending",
  severity: "muted",
  message,
  details: [],
});

export function checkCPU(build: Build): CheckResult {
  const { cpu, motherboard } = build;
  if (!cpu) return pending("cpu", "Processor", "No processor selected yet.");
  if (!motherboard)
    return pending("cpu", "Processor", `${cpu.model} needs an ${cpu.socket} motherboard to validate.`);
  if (cpu.socket !== motherboard.socket) {
    return {
      category: "cpu",
      label: "Processor",
      status: "incompatible",
      severity: "error",
      message: `${cpu.model} cannot be installed on this motherboard.`,
      details: [
        `CPU socket: ${cpu.socket}`,
        `Motherboard socket: ${motherboard.socket}`,
        "Sockets are physically and electrically different — the CPU will not seat.",
      ],
    };
  }
  return {
    category: "cpu",
    label: "Processor",
    status: "compatible",
    severity: "success",
    message: `${cpu.model} matches the motherboard socket.`,
    details: [
      `CPU socket: ${cpu.socket}`,
      `Motherboard socket: ${motherboard.socket}`,
      `Chipset: ${motherboard.chipset}`,
      `Memory support: ${cpu.ramGeneration}`,
    ],
  };
}

export function checkMotherboard(build: Build): CheckResult {
  const { motherboard, case: pcCase } = build;
  if (!motherboard) return pending("motherboard", "Motherboard", "No motherboard selected yet.");
  if (!pcCase)
    return pending(
      "motherboard",
      "Motherboard",
      `${motherboard.formFactor} board — select a case to verify it fits.`,
    );
  if (!pcCase.formFactors.includes(motherboard.formFactor)) {
    return {
      category: "motherboard",
      label: "Motherboard",
      status: "incompatible",
      severity: "error",
      message: `A ${motherboard.formFactor} motherboard does not fit this case.`,
      details: [
        `Motherboard form factor: ${motherboard.formFactor}`,
        `Case supports: ${pcCase.formFactors.join(", ")}`,
      ],
    };
  }
  return {
    category: "motherboard",
    label: "Motherboard",
    status: "compatible",
    severity: "success",
    message: `${motherboard.formFactor} board is supported by ${pcCase.model}.`,
    details: [
      `Motherboard form factor: ${motherboard.formFactor}`,
      `Case supports: ${pcCase.formFactors.join(", ")}`,
      `Case dimensions: ${pcCase.dimensions}`,
    ],
  };
}

export function checkRAM(build: Build): CheckResult {
  const { ram, motherboard, cpu } = build;
  if (!ram) return pending("ram", "Memory", "No memory kit selected yet.");
  if (!motherboard)
    return pending("ram", "Memory", `${ram.capacity}GB ${ram.generation} — select a motherboard to verify.`);

  if (ram.generation !== motherboard.ramType) {
    return {
      category: "ram",
      label: "Memory",
      status: "incompatible",
      severity: "error",
      message: `${ram.generation} memory cannot be used on a ${motherboard.ramType} motherboard.`,
      details: [
        `Kit: ${ram.capacity}GB ${ram.generation}-${ram.frequency}`,
        `Motherboard memory type: ${motherboard.ramType}`,
        "DDR4 and DDR5 slots are keyed differently and are not interchangeable.",
      ],
    };
  }
  if (cpu && cpu.ramGeneration !== ram.generation) {
    return {
      category: "ram",
      label: "Memory",
      status: "incompatible",
      severity: "error",
      message: `${cpu.model} does not support ${ram.generation} memory.`,
      details: [`CPU memory controller: ${cpu.ramGeneration}`, `Kit: ${ram.generation}`],
    };
  }
  if (ram.modules > motherboard.ramSlots) {
    return {
      category: "ram",
      label: "Memory",
      status: "incompatible",
      severity: "error",
      message: `This kit has ${ram.modules} modules but the board only has ${motherboard.ramSlots} slots.`,
      details: [`Kit modules: ${ram.modules}`, `Board slots: ${motherboard.ramSlots}`],
    };
  }
  if (ram.capacity > motherboard.maxRam) {
    return {
      category: "ram",
      label: "Memory",
      status: "incompatible",
      severity: "error",
      message: `Kit capacity exceeds the motherboard maximum.`,
      details: [`Kit: ${ram.capacity}GB`, `Board maximum: ${motherboard.maxRam}GB`],
    };
  }

  const details = [
    `Kit: ${ram.capacity}GB (${ram.modules} × ${ram.capacity / ram.modules}GB) ${ram.generation}-${ram.frequency} CL${ram.casLatency}`,
    `Board supports up to ${motherboard.maxRamFrequency} MT/s and ${motherboard.maxRam}GB`,
    `Slots used: ${ram.modules} of ${motherboard.ramSlots}`,
  ];

  if (ram.frequency > motherboard.maxRamFrequency) {
    return {
      category: "ram",
      label: "Memory",
      status: "warning",
      severity: "warning",
      message: `Memory will run below its rated speed on this motherboard.`,
      details: [
        ...details,
        `Kit rated ${ram.frequency} MT/s vs board limit ${motherboard.maxRamFrequency} MT/s.`,
      ],
    };
  }
  if (ram.modules === motherboard.ramSlots) {
    return {
      category: "ram",
      label: "Memory",
      status: "warning",
      severity: "warning",
      message: "All memory slots are occupied — no room for a capacity upgrade.",
      details: [...details, "Future RAM upgrades will require replacing existing modules."],
    };
  }
  return {
    category: "ram",
    label: "Memory",
    status: "compatible",
    severity: "success",
    message: `${ram.capacity}GB ${ram.generation}-${ram.frequency} runs at full rated speed.`,
    details,
  };
}

export function checkGPU(build: Build): CheckResult {
  const { gpu, case: pcCase, motherboard } = build;
  if (!gpu) return pending("gpu", "Graphics card", "No graphics card selected yet.");
  if (!pcCase)
    return pending("gpu", "Graphics card", `${gpu.model} is ${gpu.lengthMm}mm long — select a case to verify.`);

  const clearance = pcCase.maxGpuLength - gpu.lengthMm;
  const base = [
    `GPU length: ${gpu.lengthMm}mm`,
    `Case clearance: ${pcCase.maxGpuLength}mm`,
    `Slot thickness: ${gpu.slots} slots`,
  ];
  if (motherboard && motherboard.pcieX16Slots < 1) {
    return {
      category: "gpu",
      label: "Graphics card",
      status: "incompatible",
      severity: "error",
      message: "The motherboard has no PCIe x16 slot for this card.",
      details: base,
    };
  }
  if (clearance < 0) {
    return {
      category: "gpu",
      label: "Graphics card",
      status: "incompatible",
      severity: "error",
      message: `GPU does not fit — it is ${Math.abs(clearance)}mm too long for this case.`,
      details: [...base, `Shortfall: ${Math.abs(clearance)}mm`],
    };
  }
  if (clearance < 15) {
    return {
      category: "gpu",
      label: "Graphics card",
      status: "warning",
      severity: "warning",
      message: `GPU fits, but only ${clearance}mm of clearance remains.`,
      details: [...base, `Available clearance: ${clearance}mm — cable routing will be tight.`],
    };
  }
  return {
    category: "gpu",
    label: "Graphics card",
    status: "compatible",
    severity: "success",
    message: `GPU fits with ${clearance}mm of clearance to spare.`,
    details: [...base, `Available clearance: ${clearance}mm`],
  };
}

export function checkCooler(build: Build): CheckResult {
  const { cooler, case: pcCase, cpu } = build;
  if (!cooler) return pending("cooler", "CPU cooler", "No CPU cooler selected yet.");

  if (cpu && !cooler.sockets.includes(cpu.socket)) {
    return {
      category: "cooler",
      label: "CPU cooler",
      status: "incompatible",
      severity: "error",
      message: `${cooler.model} has no mounting kit for ${cpu.socket}.`,
      details: [`CPU socket: ${cpu.socket}`, `Cooler supports: ${cooler.sockets.join(", ")}`],
    };
  }

  const thermal: string[] = [];
  if (cpu) {
    thermal.push(`Cooler rated for ${cooler.tdpRating}W — CPU estimated at ${cpu.power_watts}W`);
  }

  if (!pcCase) {
    return pending(
      "cooler",
      "CPU cooler",
      cooler.type === "AIO"
        ? `${cooler.radiatorSize}mm AIO — select a case to verify radiator support.`
        : `${cooler.heightMm}mm tall air cooler — select a case to verify height.`,
    );
  }

  if (cooler.type === "AIO" && cooler.radiatorSize) {
    const best = Math.max(pcCase.frontRadiator, pcCase.topRadiator, pcCase.rearRadiator);
    const mounts = [
      `Front radiator support: ${pcCase.frontRadiator || "none"}${pcCase.frontRadiator ? "mm" : ""}`,
      `Top radiator support: ${pcCase.topRadiator || "none"}${pcCase.topRadiator ? "mm" : ""}`,
      `Rear radiator support: ${pcCase.rearRadiator || "none"}${pcCase.rearRadiator ? "mm" : ""}`,
    ];
    if (best < cooler.radiatorSize) {
      return {
        category: "cooler",
        label: "CPU cooler",
        status: "incompatible",
        severity: "error",
        message: `This case cannot mount a ${cooler.radiatorSize}mm radiator.`,
        details: [`Radiator: ${cooler.radiatorSize}mm`, ...mounts, `Largest supported: ${best}mm`],
      };
    }
    return {
      category: "cooler",
      label: "CPU cooler",
      status: "compatible",
      severity: "success",
      message: `${cooler.radiatorSize}mm radiator mounts in this case.`,
      details: [`Radiator: ${cooler.radiatorSize}mm`, ...mounts, ...thermal],
    };
  }

  const height = cooler.heightMm ?? 0;
  const clearance = pcCase.maxCoolerHeight - height;
  const base = [`Cooler height: ${height}mm`, `Case clearance: ${pcCase.maxCoolerHeight}mm`];
  if (clearance < 0) {
    return {
      category: "cooler",
      label: "CPU cooler",
      status: "incompatible",
      severity: "error",
      message: `Cooler is ${Math.abs(clearance)}mm too tall for this case.`,
      details: [...base, ...thermal],
    };
  }
  if (clearance < 6) {
    return {
      category: "cooler",
      label: "CPU cooler",
      status: "warning",
      severity: "warning",
      message: `Cooler fits with only ${clearance}mm to the side panel.`,
      details: [...base, ...thermal],
    };
  }
  return {
    category: "cooler",
    label: "CPU cooler",
    status: "compatible",
    severity: "success",
    message: `Cooler fits with ${clearance}mm of clearance.`,
    details: [...base, `Available clearance: ${clearance}mm`, ...thermal],
  };
}

export function checkPSU(build: Build): CheckResult {
  const { psu, gpu } = build;
  if (!psu) return pending("psu", "Power supply", "No power supply selected yet.");
  const h = calculatePSUHeadroom(build);
  const details = [
    `Estimated system load: ${h.systemWatts}W (calculated)`,
    `PSU capacity: ${psu.wattage}W ${psu.plusRating}`,
    h.headroomWatts >= 0
      ? `Available headroom: ${h.headroomWatts}W (${h.headroomPercent.toFixed(1)}%)`
      : `Power deficit: ${h.deficitWatts}W`,
  ];
  if (gpu) {
    details.push(`GPU connector: ${gpu.powerConnectors}`);
    if (gpu.powerConnectors.includes("12V") && !psu.hpwr) {
      return {
        category: "psu",
        label: "Power supply",
        status: "warning",
        severity: "warning",
        message: "This PSU has no native 12V-2x6 connector for the selected GPU.",
        details: [...details, `PSU ATX version: ${psu.atxVersion}`, "An adapter will be required."],
      };
    }
  }
  if (h.status === "insufficient") {
    return {
      category: "psu",
      label: "Power supply",
      status: "incompatible",
      severity: "error",
      message: h.message,
      details,
    };
  }
  if (h.status === "low") {
    return { category: "psu", label: "Power supply", status: "warning", severity: "warning", message: h.message, details };
  }
  return { category: "psu", label: "Power supply", status: "compatible", severity: "success", message: h.message, details };
}

export function checkCase(build: Build): CheckResult {
  const { case: pcCase, fans } = build;
  if (!pcCase) return pending("case", "Case", "No case selected yet.");
  const totalFans = pcCase.includedFans + (fans?.quantity ?? 0);
  const details = [
    `Supported form factors: ${pcCase.formFactors.join(", ")}`,
    `Max GPU length: ${pcCase.maxGpuLength}mm · Max cooler height: ${pcCase.maxCoolerHeight}mm`,
    `Fan mounts: ${totalFans} of ${pcCase.fanMounts} populated`,
    `Front I/O: ${pcCase.frontUsbA} × USB-A, ${pcCase.frontUsbC} × USB-C`,
  ];
  if (totalFans === 0) {
    return {
      category: "case",
      label: "Case",
      status: "warning",
      severity: "warning",
      message: "This case ships with no fans — airflow will be poor without adding some.",
      details,
    };
  }
  if (totalFans < 3) {
    return {
      category: "case",
      label: "Case",
      status: "warning",
      severity: "warning",
      message: `Only ${totalFans} fan${totalFans === 1 ? "" : "s"} installed for ${pcCase.fanMounts} mounts.`,
      details,
    };
  }
  return {
    category: "case",
    label: "Case",
    status: "compatible",
    severity: "success",
    message: `${pcCase.model} accommodates every selected part with ${totalFans} fans installed.`,
    details,
  };
}

export function checkStorage(build: Build): CheckResult {
  const { storage, motherboard } = build;
  if (storage.length === 0) return pending("storage", "Storage", "No storage drive selected yet.");
  if (!motherboard)
    return pending("storage", "Storage", `${storage.length} drive(s) selected — select a motherboard to verify slots.`);
  const m2Used = storage.filter((s) => s.slot === "M.2").length;
  const sataUsed = storage.filter((s) => s.slot === "SATA").length;
  const details = [
    `M.2 slots: ${m2Used} of ${motherboard.m2Slots} used`,
    `SATA ports: ${sataUsed} of ${motherboard.sataPorts} used`,
  ];
  if (m2Used > motherboard.m2Slots) {
    return {
      category: "storage",
      label: "Storage",
      status: "incompatible",
      severity: "error",
      message: `You selected ${m2Used} M.2 drives but the board has only ${motherboard.m2Slots} M.2 slots.`,
      details,
    };
  }
  if (sataUsed > motherboard.sataPorts) {
    return {
      category: "storage",
      label: "Storage",
      status: "incompatible",
      severity: "error",
      message: `You selected ${sataUsed} SATA drives but the board has only ${motherboard.sataPorts} SATA ports.`,
      details,
    };
  }
  const fastest = storage.find((s) => s.slot === "M.2");
  if (fastest?.pcieGeneration && motherboard.chipset && fastest.pcieGeneration > 4 && build.cpu && build.cpu.pcieGeneration < 5) {
    return {
      category: "storage",
      label: "Storage",
      status: "warning",
      severity: "warning",
      message: "A PCIe 5.0 drive will run at PCIe 4.0 speeds on this platform.",
      details,
    };
  }
  return {
    category: "storage",
    label: "Storage",
    status: "compatible",
    severity: "success",
    message: `All drives have a slot: ${m2Used} M.2 and ${sataUsed} SATA in use.`,
    details,
  };
}

export function runAllChecks(build: Build): CheckResult[] {
  return [
    checkCPU(build),
    checkMotherboard(build),
    checkRAM(build),
    checkGPU(build),
    checkCooler(build),
    checkStorage(build),
    checkPSU(build),
    checkCase(build),
  ];
}

export interface ExpansionReport {
  m2: { total: number; used: number; available: number };
  sata: { total: number; used: number; available: number };
  ram: { total: number; used: number; available: number; maxCapacity: number };
  pcieX16: { total: number; used: number; available: number };
  pcieSmall: { total: number; used: number; available: number };
  fanHeaders: { total: number; used: number; available: number };
}

export function expansionReport(build: Build): ExpansionReport | null {
  const mb = build.motherboard;
  if (!mb) return null;
  const m2Used = build.storage.filter((s) => s.slot === "M.2").length;
  const sataUsed = build.storage.filter((s) => s.slot === "SATA").length;
  const ramUsed = build.ram?.modules ?? 0;
  const x16Used = build.gpu ? 1 : 0;
  const fanHeadersUsed = (build.cooler?.fans ?? 0) + (build.fans?.quantity ?? 0) + (build.case?.includedFans ?? 0);
  return {
    m2: { total: mb.m2Slots, used: m2Used, available: Math.max(0, mb.m2Slots - m2Used) },
    sata: { total: mb.sataPorts, used: sataUsed, available: Math.max(0, mb.sataPorts - sataUsed) },
    ram: {
      total: mb.ramSlots,
      used: ramUsed,
      available: Math.max(0, mb.ramSlots - ramUsed),
      maxCapacity: mb.maxRam,
    },
    pcieX16: { total: mb.pcieX16Slots, used: x16Used, available: Math.max(0, mb.pcieX16Slots - x16Used) },
    pcieSmall: { total: mb.pcieSmallSlots, used: 0, available: mb.pcieSmallSlots },
    fanHeaders: {
      total: mb.fanHeaders,
      used: Math.min(mb.fanHeaders, fanHeadersUsed),
      available: Math.max(0, mb.fanHeaders - fanHeadersUsed),
    },
  };
}
