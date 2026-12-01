import {
  Cpu,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  Gpu,
  Zap,
  PcCase,
  type LucideIcon,
} from "lucide-react";

import type { Category } from "@/types/types";

export const CATEGORY_META: {
  id: Category;
  label: string;
  title: string;
  Icon: LucideIcon;
}[] = [
  { id: "cpu", label: "CPU", title: "Processor", Icon: Cpu },
  { id: "mobo", label: "Mobo", title: "Motherboard", Icon: CircuitBoard },
  { id: "ram", label: "RAM", title: "Memory", Icon: MemoryStick },
  { id: "storage", label: "Storage", title: "Storage", Icon: HardDrive },
  { id: "gpu", label: "GPU", title: "Graphics Card", Icon: Gpu },
  { id: "psu", label: "PSU", title: "Power Supply", Icon: Zap },
  { id: "case", label: "Case", title: "Case", Icon: PcCase },
];