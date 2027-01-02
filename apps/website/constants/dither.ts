import type { DitherTone } from "@/types/dither";

export const DITHER_COLORS: Readonly<Record<DitherTone, string>> = {
  red: "bg-[#f00605]",
  blue: "bg-[#0598f4]",
  split: "bg-linear-to-r/oklab from-[#f00605] via-[#9a4a9c] to-[#0598f4]",
};

export const DITHER_COVERS = { light: "#ffffff", dark: "#0d0f12" } as const;

export const DITHER_BACKGROUNDS: Readonly<Record<DitherTone, string>> = {
  red: "bg-red-tint",
  blue: "bg-blue-tint",
  split: "bg-linear-to-r/oklab from-red-tint to-blue-tint",
};

export const DITHER_SHADER = {
  colorBack: "#00000000",
  shape: "wave",
  type: "4x4",
  size: 2.9,
  scale: 0.53,
  rotation: 180,
  speed: 0.5,
  fit: "cover",
  minPixelRatio: 1,
} as const;

export const DITHER_PIXELS = { desktop: 1_500_000, touch: 500_000 } as const;

export const MIN_DEVICE_MEMORY_GB = 4;

export const IDLE_FALLBACK_MS = 200;

export const DITHER_MARGIN = "150px";
