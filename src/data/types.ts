export type Brand = string;

export interface BaseComponent {
  id: string;
  brand: Brand;
  model: string;
  price: number;
  image: string;
}

export interface CPU extends BaseComponent {
  socket: string;
  cores: number;
  threads: number;
  baseClock: number;
  boostClock: number;
  tdp: number;
  /** Configurable estimated power draw used by the power engine. */
  power_watts: number;
  igpu: string | null;
  ramGeneration: "DDR4" | "DDR5";
  maxRam: number;
  pcieGeneration: number;
  benchmarks: {
    cinebench24Single: number;
    cinebench24Multi: number;
    geekbench6Single: number;
    geekbench6Multi: number;
    /** 0-100 relative gaming CPU capability */
    gamingIndex: number;
  };
}

export interface GPU extends BaseComponent {
  vram: number;
  vramType: string;
  lengthMm: number;
  slots: number;
  heightMm: number;
  recommendedPsu: number;
  power_watts: number;
  maxBoardPower: number;
  powerConnectors: string;
  pcieGeneration: number;
  hdmiVersion: string;
  displayPortVersion: string;
  maxResolution: string;
  maxRefresh: number;
  rayTracing: boolean;
  upscaling: Array<"DLSS" | "FSR" | "XeSS">;
  frameGeneration: boolean;
  benchmarks: {
    timeSpy: number;
    steelNomad: number;
    superposition: number;
    /** 0-100 relative raster performance index (RTX 4090 ~ 100) */
    rasterIndex: number;
    rtPenalty: number;
  };
}

export type FormFactor = "ATX" | "Micro-ATX" | "Mini-ITX" | "E-ATX";

export interface Motherboard extends BaseComponent {
  socket: string;
  chipset: string;
  formFactor: FormFactor;
  ramType: "DDR4" | "DDR5";
  maxRam: number;
  ramSlots: number;
  maxRamFrequency: number;
  pcieX16Slots: number;
  pcieSmallSlots: number;
  m2Slots: number;
  sataPorts: number;
  wifi: boolean;
  wifiVersion: string | null;
  bluetooth: boolean;
  bluetoothVersion: string | null;
  ethernet: string;
  usb2: number;
  usb3a: number;
  usbC: number;
  usbCGeneration: string | null;
  hdmi: number;
  displayPort: number;
  audioPorts: number;
  opticalAudio: boolean;
  biosFlashback: boolean;
  argbHeaders: number;
  rgbHeaders: number;
  fanHeaders: number;
  power_watts: number;
}

export interface RAMKit extends BaseComponent {
  generation: "DDR4" | "DDR5";
  capacity: number;
  modules: number;
  frequency: number;
  casLatency: number;
  voltage: number;
  rgb: boolean;
  power_watts: number;
}

export interface Storage extends BaseComponent {
  type: "NVMe SSD" | "SATA SSD" | "HDD";
  interface: string;
  pcieGeneration: number | null;
  capacity: number;
  readSpeed: number;
  writeSpeed: number;
  slot: "M.2" | "SATA";
  power_watts: number;
}

export interface PSU extends BaseComponent {
  wattage: number;
  efficiency: string;
  plusRating: "80+ Bronze" | "80+ Gold" | "80+ Platinum" | "80+ Titanium";
  atxVersion: string;
  pcieConnectors: number;
  hpwr: boolean;
  epsConnectors: number;
  sataConnectors: number;
  modular: string;
}

export type CoolerType = "Air" | "AIO";

export interface Cooler extends BaseComponent {
  type: CoolerType;
  heightMm: number | null;
  radiatorSize: number | null;
  sockets: string[];
  tdpRating: number;
  fans: number;
  noiseDb: number;
  power_watts: number;
}

export interface PCCase extends BaseComponent {
  formFactors: FormFactor[];
  maxGpuLength: number;
  maxCoolerHeight: number;
  frontRadiator: number;
  topRadiator: number;
  rearRadiator: number;
  fanMounts: number;
  includedFans: number;
  frontUsbA: number;
  frontUsbC: number;
  sidePanel: string;
  dimensions: string;
  airflowScore: number;
}

export interface CaseFan extends BaseComponent {
  sizeMm: number;
  quantity: number;
  rpm: number;
  airflowCfm: number;
  noiseDb: number;
  rgb: boolean;
  power_watts: number;
}

export type CategoryId =
  | "cpu"
  | "motherboard"
  | "ram"
  | "gpu"
  | "cooler"
  | "storage"
  | "psu"
  | "case"
  | "fans";

export interface Build {
  cpu: CPU | null;
  motherboard: Motherboard | null;
  ram: RAMKit | null;
  gpu: GPU | null;
  cooler: Cooler | null;
  storage: Storage[];
  psu: PSU | null;
  case: PCCase | null;
  fans: CaseFan | null;
}
