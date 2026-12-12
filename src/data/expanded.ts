import type { BaseComponent, CPU, CaseFan, Cooler, GPU, Motherboard, PCCase, PSU, RAMKit, Storage } from "./types";
import { cpus } from "./cpus";
import { gpus } from "./gpus";
import { motherboards } from "./motherboards";
import { ramKits } from "./ram";
import { storageDevices } from "./storage";
import { psus } from "./psus";
import { coolers } from "./coolers";
import { cases } from "./cases";
import { caseFans } from "./fans";

type Variant<T extends BaseComponent> = Pick<T, "id" | "brand" | "model" | "price"> & { patch?: Partial<T> };

function expand<T extends BaseComponent>(seeds: readonly T[], variants: Variant<T>[]): T[] {
  return variants.map((variant, index) => {
    const seed = seeds[index % seeds.length];
    if (!seed) throw new Error("A catalogue category needs at least one seed item.");
    const { patch, ...identity } = variant;
    return { ...seed, ...identity, ...patch };
  });
}

const cpuSpecs: Array<[string, string, number, string, number, number, number, number, number]> = [
  ["Intel", "Core Ultra 5 245K", 29990, "LGA1851", 14, 14, 4.2, 5.2, 77],
  ["Intel", "Core i9-14900K", 57990, "LGA1700", 24, 32, 3.2, 6, 190],
  ["Intel", "Core i7-14700K", 42990, "LGA1700", 20, 28, 3.4, 5.6, 170],
  ["Intel", "Core i5-13600K", 24990, "LGA1700", 14, 20, 3.5, 5.1, 150],
  ["Intel", "Core i3-14100", 11990, "LGA1700", 4, 8, 3.5, 4.7, 65],
  ["AMD", "Ryzen 9 9900X", 49990, "AM5", 12, 24, 4.4, 5.6, 140],
  ["AMD", "Ryzen 5 9600X", 26990, "AM5", 6, 12, 3.9, 5.4, 75],
  ["AMD", "Ryzen 7 7800X3D", 39990, "AM5", 8, 16, 4.2, 5, 100],
  ["AMD", "Ryzen 9 7950X3D", 63990, "AM5", 16, 32, 4.2, 5.7, 150],
  ["AMD", "Ryzen 5 5600X", 11990, "AM4", 6, 12, 3.7, 4.6, 80],
  ["AMD", "Ryzen 7 5800X", 16990, "AM4", 8, 16, 3.8, 4.7, 120],
  ["AMD", "Ryzen 9 5900X", 26990, "AM4", 12, 24, 3.7, 4.8, 145],
];
export const extraCpus = expand(cpus, cpuSpecs.map(([brand, model, price, socket, cores, threads, baseClock, boostClock, power]) => ({
  id: `cpu-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: {
    socket, cores, threads, baseClock, boostClock, tdp: power, power_watts: power,
    ramGeneration: socket === "AM4" ? "DDR4" : "DDR5", maxRam: socket === "AM4" ? 128 : 192,
    pcieGeneration: socket === "AM4" || socket === "LGA1700" ? 4 : 5,
    igpu: socket === "AM4" || model.endsWith("KF") ? null : "Integrated graphics",
    benchmarks: { cinebench24Single: Math.round(85 + boostClock * 9), cinebench24Multi: cores * 82, geekbench6Single: Math.round(1900 + boostClock * 270), geekbench6Multi: threads * 660, gamingIndex: Math.min(100, Math.round(cores * 6 + boostClock * 7)) },
  },
})));

const gpuSpecs: Array<[string, string, number, number, number, number, number]> = [
  ["NVIDIA", "GeForce RTX 5060", 35990, 8, 145, 225, 54], ["NVIDIA", "GeForce RTX 4090 Founders Edition", 199990, 24, 450, 575, 142],
  ["NVIDIA", "GeForce RTX 4080 SUPER", 109990, 16, 320, 450, 100], ["NVIDIA", "GeForce RTX 4070 SUPER", 61990, 12, 220, 300, 75],
  ["NVIDIA", "GeForce RTX 4060 Ti 16GB", 44990, 16, 165, 260, 48], ["NVIDIA", "GeForce RTX 3060 12GB", 27990, 12, 170, 250, 38],
  ["AMD", "Radeon RX 7900 XTX", 99990, 24, 355, 420, 125], ["AMD", "Radeon RX 7800 XT", 56990, 16, 263, 320, 78],
  ["AMD", "Radeon RX 7700 XT", 46990, 12, 245, 300, 62], ["AMD", "Radeon RX 7600 XT", 33990, 16, 190, 250, 45],
  ["AMD", "Radeon RX 6750 XT", 32990, 12, 250, 300, 51], ["Intel", "Arc B570", 21990, 10, 150, 220, 35],
];
export const extraGpus = expand(gpus, gpuSpecs.map(([brand, model, price, vram, watts, maxBoardPower, rasterIndex]) => ({
  id: `gpu-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { vram, vramType: brand === "NVIDIA" && model.includes("RTX 50") ? "GDDR7" : "GDDR6", lengthMm: rasterIndex > 115 ? 340 : rasterIndex < 50 ? 245 : 300, slots: rasterIndex > 110 ? 3 : 2, heightMm: 135, recommendedPsu: watts > 350 ? 850 : watts > 240 ? 750 : 600, power_watts: watts, maxBoardPower, powerConnectors: watts > 300 ? "1 × 12V-2x6" : "2 × 8-pin", pcieGeneration: 4, hdmiVersion: "HDMI 2.1", displayPortVersion: "DisplayPort 2.1", maxResolution: "7680 × 4320", maxRefresh: 240, rayTracing: brand !== "Intel", upscaling: brand === "NVIDIA" ? ["DLSS"] : brand === "AMD" ? ["FSR"] : ["XeSS"], frameGeneration: brand !== "Intel", benchmarks: { timeSpy: rasterIndex * 290, steelNomad: rasterIndex * 84, superposition: rasterIndex * 210, rasterIndex, rtPenalty: brand === "NVIDIA" ? 0.72 : 0.62 } },
})));

const boardSpecs: Array<[string, string, number, string, string, Motherboard["formFactor"]]> = [
  ["ASUS", "ROG Crosshair X870E Hero", 69990, "AM5", "X870E", "ATX"], ["ASUS", "Prime X670E-Pro WiFi", 32990, "AM5", "X670E", "ATX"],
  ["ASUS", "TUF Gaming B650-Plus WiFi", 21990, "AM5", "B650", "ATX"], ["ASUS", "Pro WS B650M-Silver", 28990, "AM5", "B650", "Micro-ATX"],
  ["ASUS", "ROG Maximus Z890 Hero", 79990, "LGA1851", "Z890", "ATX"], ["MSI", "MEG Z890 ACE", 89990, "LGA1851", "Z890", "ATX"],
  ["MSI", "PRO Z890-P WiFi", 29990, "LGA1851", "Z890", "ATX"], ["ASUS", "ROG Maximus Z790 Dark Hero", 69990, "LGA1700", "Z790", "ATX"],
  ["ASUS", "Prime Z790-A WiFi", 33990, "LGA1700", "Z790", "ATX"], ["ASUS", "TUF Gaming H770-Pro WiFi", 28990, "LGA1700", "H770", "ATX"],
  ["ASUS", "ROG Strix B760-I Gaming WiFi", 28990, "LGA1700", "B760", "Mini-ITX"], ["ASUS", "ROG Strix X570-E Gaming", 33990, "AM4", "X570", "ATX"],
];
export const extraMotherboards = expand(motherboards, boardSpecs.map(([brand, model, price, socket, chipset, formFactor]) => ({
  id: `mb-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { socket, chipset, formFactor, ramType: socket === "AM4" ? "DDR4" : "DDR5", maxRam: formFactor === "Mini-ITX" ? 96 : 192, ramSlots: formFactor === "Mini-ITX" ? 2 : 4, maxRamFrequency: socket === "AM4" ? 4400 : 8000, pcieX16Slots: formFactor === "Mini-ITX" ? 1 : 2, pcieSmallSlots: formFactor === "Mini-ITX" ? 0 : 1, m2Slots: formFactor === "Mini-ITX" ? 2 : 4, sataPorts: 4, wifi: true, wifiVersion: "Wi-Fi 6E", bluetooth: true, bluetoothVersion: "5.3", power_watts: 55 },
})));

const ramSpecs: Array<[string, string, number, RAMKit["generation"], number, number, number, boolean]> = [
  ["Corsair", "Dominator Titanium 64GB", 22990, "DDR5", 64, 2, 6000, true], ["Corsair", "Vengeance 32GB 5200", 7990, "DDR5", 32, 2, 5200, false],
  ["G.Skill", "Trident Z5 Royal 32GB 7200", 18990, "DDR5", 32, 2, 7200, true], ["Kingston", "Fury Renegade 48GB", 15990, "DDR5", 48, 2, 6400, true],
  ["TeamGroup", "T-Force Delta RGB 32GB", 10990, "DDR5", 32, 2, 6000, true], ["Crucial", "Pro 32GB 4800", 7990, "DDR5", 32, 2, 4800, false],
  ["XPG", "Lancer 32GB", 9990, "DDR5", 32, 2, 6000, true], ["G.Skill", "Trident Z Neo 32GB 3600", 8990, "DDR4", 32, 2, 3600, true],
  ["Corsair", "Vengeance RGB Pro 16GB", 5490, "DDR4", 16, 2, 3200, true], ["Kingston", "Fury Renegade 32GB 4000", 9990, "DDR4", 32, 2, 4000, false],
  ["Crucial", "Ballistix 16GB 3600", 4990, "DDR4", 16, 2, 3600, false], ["G.Skill", "Ripjaws V 16GB 3200", 3990, "DDR4", 16, 2, 3200, false],
  ["TeamGroup", "T-Force Vulcan Z 32GB", 6990, "DDR4", 32, 2, 3200, false], ["Patriot", "Viper Steel 16GB 4400", 6990, "DDR4", 16, 2, 4400, false],
];
export const extraRamKits = expand(ramKits, ramSpecs.map(([brand, model, price, generation, capacity, modules, frequency, rgb]) => ({
  id: `ram-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { generation, capacity, modules, frequency, casLatency: frequency >= 7000 ? 36 : frequency >= 6000 ? 30 : 36, voltage: generation === "DDR5" ? 1.35 : 1.35, rgb, power_watts: 10 },
})));

const storageSpecs: Array<[string, string, number, Storage["type"], number, number, number, Storage["slot"]]> = [
  ["Samsung", "990 EVO 1TB", 8990, "NVMe SSD", 5000, 4200, 1000, "M.2"], ["WD", "Black SN850X 2TB", 18990, "NVMe SSD", 7300, 6600, 2000, "M.2"],
  ["Crucial", "P5 Plus 2TB", 15990, "NVMe SSD", 6600, 5000, 2000, "M.2"], ["Kingston", "KC3000 1TB", 10990, "NVMe SSD", 7000, 6000, 1000, "M.2"],
  ["Sabrent", "Rocket 4 Plus 2TB", 19990, "NVMe SSD", 7100, 6600, 2000, "M.2"], ["SK hynix", "Platinum P41 2TB", 21990, "NVMe SSD", 7000, 6500, 2000, "M.2"],
  ["MSI", "Spatium M570 2TB", 23990, "NVMe SSD", 10000, 9000, 2000, "M.2"], ["Corsair", "MP700 2TB", 28990, "NVMe SSD", 10000, 10000, 2000, "M.2"],
  ["Crucial", "MX500 2TB", 15990, "SATA SSD", 560, 510, 2000, "SATA"], ["WD", "Blue SA510 1TB", 7990, "SATA SSD", 560, 520, 1000, "SATA"],
  ["SanDisk", "Ultra 3D 2TB", 16990, "SATA SSD", 560, 530, 2000, "SATA"], ["WD", "Red Plus 8TB", 25990, "HDD", 215, 210, 8000, "SATA"],
  ["Seagate", "Exos 16TB", 45990, "HDD", 260, 250, 16000, "SATA"], ["WD", "Blue 2TB", 7990, "HDD", 180, 175, 2000, "SATA"],
];
export const extraStorageDevices = expand(storageDevices, storageSpecs.map(([brand, model, price, type, readSpeed, writeSpeed, capacity, slot]) => ({
  id: `drive-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { type, interface: slot === "M.2" ? "PCIe 4.0 x4" : "SATA III 6Gb/s", pcieGeneration: slot === "M.2" ? 4 : null, readSpeed, writeSpeed, capacity, slot, power_watts: type === "HDD" ? 8 : 6 },
})));

const psuSpecs: Array<[string, string, number, number, PSU["plusRating"]]> = [
  ["Seasonic", "Focus GX-850", 14990, 850, "80+ Gold"], ["EVGA", "SuperNOVA 750 G6", 13990, 750, "80+ Gold"],
  ["be quiet!", "Straight Power 12 1000W", 26990, 1000, "80+ Platinum"], ["ASUS", "ROG Thor 1200W P2", 49990, 1200, "80+ Platinum"],
  ["Thermaltake", "Toughpower GF3 1200W", 29990, 1200, "80+ Gold"], ["Corsair", "HX1500i", 49990, 1500, "80+ Platinum"],
  ["DeepCool", "PX1000G", 18990, 1000, "80+ Gold"], ["Phanteks", "AMP 850W", 13990, 850, "80+ Gold"],
  ["Fractal", "Ion+ 2 860W", 15990, 860, "80+ Platinum"], ["Corsair", "SF750 SFX", 17990, 750, "80+ Platinum"],
  ["SilverStone", "SX1000 SFX-L", 27990, 1000, "80+ Platinum"], ["Cooler Master", "V850 SFX Gold", 18990, 850, "80+ Gold"],
  ["Lian Li", "SP850 SFX", 17990, 850, "80+ Gold"], ["Fractal", "Terra SFX 600W", 15990, 600, "80+ Gold"],
];
export const extraPsus = expand(psus, psuSpecs.map(([brand, model, price, wattage, plusRating]) => ({
  id: `psu-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { wattage, efficiency: "90% typical", plusRating, atxVersion: "ATX 3.1", pcieConnectors: wattage >= 850 ? 4 : 3, hpwr: wattage >= 750, epsConnectors: 2, sataConnectors: 8, modular: "Fully modular" },
})));

const coolerSpecs: Array<[string, string, number, Cooler["type"], number, number]> = [
  ["Noctua", "NH-U12A chromax.black", 14990, "Air", 158, 0], ["Scythe", "Fuma 3", 8990, "Air", 154, 0],
  ["be quiet!", "Dark Rock Pro 5", 15990, "Air", 168, 0], ["DeepCool", "AK620", 7990, "Air", 160, 0],
  ["Cooler Master", "Hyper 212 Halo", 4990, "Air", 154, 0], ["SilverStone", "Silver Soul 135", 6990, "Air", 135, 0],
  ["Noctua", "NH-L9i chromax.black", 6990, "Air", 37, 0], ["Corsair", "iCUE Link H150i LCD", 29990, "AIO", 0, 360],
  ["NZXT", "Kraken Elite 360 RGB", 31990, "AIO", 0, 360], ["ASUS", "ROG Ryujin III 360", 39990, "AIO", 0, 360],
  ["EK", "Nucleus AIO CR360", 22990, "AIO", 0, 360], ["DeepCool", "LS720 SE", 14990, "AIO", 0, 360],
  ["Fractal", "Lumen S28 RGB", 15990, "AIO", 0, 280],
];
export const extraCoolers = expand(coolers, coolerSpecs.map(([brand, model, price, type, heightMm, radiatorSize]) => ({
  id: `cool-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { type, heightMm: type === "Air" ? heightMm : null, radiatorSize: type === "AIO" ? radiatorSize : null, sockets: ["AM5", "AM4", "LGA1700", "LGA1851"], tdpRating: type === "AIO" ? 300 : heightMm < 100 ? 95 : 220, fans: type === "AIO" ? 3 : 2, noiseDb: 28, power_watts: type === "AIO" ? 20 : 6 },
})));

const caseSpecs: Array<[string, string, number, PCCase["formFactors"], number, number, number]> = [
  ["NZXT", "H9 Flow", 17990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 435, 165, 10], ["Fractal Design", "North", 14990, ["ATX", "Micro-ATX", "Mini-ITX"], 355, 170, 7],
  ["Fractal Design", "Meshify 2", 17990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 467, 185, 9], ["Phanteks", "NV7", 24990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 450, 185, 12],
  ["ASUS", "TUF Gaming GT502", 15990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 400, 163, 10], ["HYTE", "Y60", 24990, ["ATX", "Micro-ATX", "Mini-ITX"], 375, 160, 8],
  ["Corsair", "5000D Airflow", 12990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 400, 170, 10], ["be quiet!", "Shadow Base 800", 19990, ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 430, 180, 10],
  ["ASUS", "Prime AP201", 7990, ["Micro-ATX", "Mini-ITX"], 338, 170, 6], ["Fractal Design", "Pop Mini Air", 8990, ["Micro-ATX", "Mini-ITX"], 365, 170, 6],
  ["Cooler Master", "NR200P Max", 21990, ["Mini-ITX"], 336, 155, 5], ["SSUPD", "Meshlicious", 12990, ["Mini-ITX"], 336, 155, 4],
  ["Fractal Design", "Terra", 17990, ["Mini-ITX"], 322, 77, 2], ["FormD", "T1 Sandwich", 27990, ["Mini-ITX"], 325, 135, 2],
];
export const extraCases = expand(cases, caseSpecs.map(([brand, model, price, formFactors, maxGpuLength, maxCoolerHeight, fanMounts]) => ({
  id: `case-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { formFactors, maxGpuLength, maxCoolerHeight, frontRadiator: maxGpuLength < 340 ? 240 : 360, topRadiator: maxGpuLength < 340 ? 240 : 360, rearRadiator: 120, fanMounts, includedFans: 2, frontUsbA: 2, frontUsbC: 1, sidePanel: "Tempered glass", dimensions: "460 × 230 × 450 mm", airflowScore: 84 },
})));

const fanSpecs: Array<[string, string, number, number, number, number, number, boolean]> = [
  ["Noctua", "NF-F12 PWM", 2490, 120, 1, 1500, 55, false], ["Arctic", "P12 Max", 1490, 120, 1, 3300, 82, false],
  ["be quiet!", "Silent Wings 4 120mm", 3290, 120, 1, 1600, 52, false], ["Corsair", "iCUE Link QX120 RGB", 4990, 120, 1, 2400, 63, true],
  ["Lian Li", "Uni Fan AL120 V2", 3490, 120, 1, 2000, 64, true], ["Phanteks", "T30-120", 3990, 120, 1, 3000, 101, false],
  ["Thermaltake", "SWAFAN 12 RGB", 4490, 120, 1, 2000, 57, true], ["Scythe", "Kaze Flex 120", 1590, 120, 1, 1200, 51, false],
  ["Noctua", "NF-A14 PWM", 2990, 140, 1, 1500, 83, false], ["Arctic", "P14 PST", 1790, 140, 1, 1700, 73, false],
  ["be quiet!", "Silent Wings Pro 4 140mm", 3990, 140, 1, 2400, 97, false], ["Corsair", "LL140 RGB", 4490, 140, 1, 1300, 51, true],
  ["NZXT", "F140 RGB Core", 2990, 140, 1, 1800, 78, true], ["Lian Li", "Uni Fan SL140 V2", 3990, 140, 1, 1600, 72, true],
  ["Fractal Design", "Aspect 14", 1990, 140, 1, 1700, 78, false],
];
export const extraCaseFans = expand(caseFans, fanSpecs.map(([brand, model, price, sizeMm, quantity, rpm, airflowCfm, rgb]) => ({
  id: `fan-${model.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, brand, model, price,
  patch: { sizeMm, quantity, rpm, airflowCfm, noiseDb: 25, rgb, power_watts: 4 },
})));

export function retailerSearchUrl(part: Pick<BaseComponent, "brand" | "model">) {
  return `https://www.amazon.in/s?k=${encodeURIComponent(`${part.brand} ${part.model}`)}`;
}