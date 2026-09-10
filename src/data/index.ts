export * from "./types";
export { cpus } from "./cpus";
export { gpus } from "./gpus";
export { motherboards } from "./motherboards";
export { ramKits } from "./ram";
export { storageDevices } from "./storage";
export { psus } from "./psus";
export { coolers } from "./coolers";
export { cases } from "./cases";
export { caseFans } from "./fans";
export * from "./games";

import { cpus } from "./cpus";
import { gpus } from "./gpus";
import { motherboards } from "./motherboards";
import { ramKits } from "./ram";
import { storageDevices } from "./storage";
import { psus } from "./psus";
import { coolers } from "./coolers";
import { cases } from "./cases";
import { caseFans } from "./fans";
import type { CategoryId } from "./types";

export const categoryMeta: Array<{
  id: CategoryId;
  label: string;
  short: string;
  description: string;
}> = [
  { id: "cpu", label: "Processor", short: "CPU", description: "Sets the socket, memory generation and CPU-bound frame ceiling." },
  { id: "motherboard", label: "Motherboard", short: "Board", description: "Defines connectivity, expansion slots and form factor." },
  { id: "ram", label: "Memory", short: "RAM", description: "Must match the board's DDR generation and slot count." },
  { id: "gpu", label: "Graphics Card", short: "GPU", description: "Largest power draw and the main case-clearance constraint." },
  { id: "cooler", label: "CPU Cooler", short: "Cooler", description: "Height or radiator size is checked against the case." },
  { id: "storage", label: "Storage", short: "Storage", description: "Consumes M.2 or SATA slots on the motherboard." },
  { id: "psu", label: "Power Supply", short: "PSU", description: "Compared against calculated system power for headroom." },
  { id: "case", label: "Case", short: "Case", description: "Sets every physical clearance limit in the build." },
  { id: "fans", label: "Case Fans", short: "Fans", description: "Adds airflow and a small amount of system power." },
];

export const catalogue = {
  cpu: cpus,
  motherboard: motherboards,
  ram: ramKits,
  gpu: gpus,
  cooler: coolers,
  storage: storageDevices,
  psu: psus,
  case: cases,
  fans: caseFans,
} as const;

export function findComponent(category: CategoryId, id: string) {
  return (catalogue[category] as ReadonlyArray<{ id: string }>).find((c) => c.id === id) ?? null;
}
