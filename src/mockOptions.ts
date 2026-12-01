import type { Category } from "@/types/types.ts";
import type { PartOption } from "@/partOption.ts";

// Temporary mock data for the UI. Delete once the the Component Panel has been wired to real Dataset.

export const MOCK_OPTIONS: Record<Category, PartOption[]> = {
  cpu: [
    {
      id: "i5-12400",
      name: "Intel Core i5-12400",
      specs: "6 cores · 65 W",
      price: 9500,
      tag: "Top pick",
    },
    {
      id: "r5-7600",
      name: "AMD Ryzen 5 7600",
      specs: "6 cores · AM5",
      price: 11500,
      tag: "Gaming",
    },
    {
      id: "i3-12100f",
      name: "Intel Core i3-12100F",
      specs: "4 cores · 58 W",
      price: 4600,
    },
    {
      id: "i5-12100f",
      name: "Intel Core i5-12100F",
      specs: "4 cores · 58 W",
      price: 4600,
    },
  ],
  mobo: [
    {
      id: "b660m-ds3h",
      name: "Gigabyte B660M DS3H DDR4",
      specs: "LGA1700 · DDR4 · mATX",
      price: 6200,
    },
    {
      id: "z790-p",
      name: "MSI PRO Z790-P WIFI DDR5",
      specs: "LGA1700 · DDR5 · ATX",
      price: 13500,
    },
    {
      id: "b650m-p",
      name: "MSI PRO B650M-P",
      specs: "AM5 · DDR5 · mATX",
      price: 8900,
    },
  ],
  ram: [
    {
      id: "vengeance-16-d4",
      name: "Corsair Vengeance LPX 16GB",
      specs: "DDR4-3200 · 2×8 GB",
      price: 2600,
    },
    {
      id: "fury-16-d5",
      name: "Kingston Fury Beast 16GB",
      specs: "DDR5-5600 · 2×8 GB",
      price: 3900,
    },
    {
      id: "ripjaws-32-d4",
      name: "G.Skill Ripjaws V 32GB",
      specs: "DDR4-3600 · 2×16 GB",
      price: 4800,
    },
  ],
  storage: [
    {
      id: "nv2-500",
      name: "Kingston NV2 500GB",
      specs: "NVMe SSD · 500 GB",
      price: 1900,
    },
    {
      id: "p3-1tb",
      name: "Crucial P3 1TB",
      specs: "NVMe SSD · 1 TB",
      price: 3500,
    },
    {
      id: "barracuda-2tb",
      name: "Seagate Barracuda 2TB",
      specs: "HDD · 2 TB",
      price: 3300,
    },
  ],
  gpu: [
    {
      id: "gtx1650",
      name: "NVIDIA GeForce GTX 1650",
      specs: "4 GB · 75 W",
      price: 9000,
    },
    {
      id: "rtx4060",
      name: "NVIDIA GeForce RTX 4060",
      specs: "8 GB · 115 W",
      price: 17500,
    },
    {
      id: "rx7600",
      name: "AMD Radeon RX 7600",
      specs: "8 GB · 165 W",
      price: 16000,
    },
  ],
  psu: [
    {
      id: "psu-450",
      name: "Corsair CV450",
      specs: "450 W · 80+ Bronze",
      price: 2800,
    },
    {
      id: "psu-650",
      name: "Corsair CX650",
      specs: "650 W · 80+ Bronze",
      price: 4500,
    },
    {
      id: "psu-750",
      name: "MSI MAG A750GL",
      specs: "750 W · 80+ Gold",
      price: 6500,
    },
  ],
  case: [
    {
      id: "case-q300l",
      name: "Cooler Master Q300L",
      specs: "mATX · ITX",
      price: 2800,
    },
    {
      id: "case-h510",
      name: "NZXT H510",
      specs: "ATX · mATX · ITX",
      price: 5500,
    },
    {
      id: "case-air903",
      name: "Montech Air 903 Max",
      specs: "ATX · mATX · ITX",
      price: 3600,
    },
  ],
};
