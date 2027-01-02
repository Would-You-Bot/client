import type { DitherLayer, DitherTone } from "@/types/dither";

const RED = "#f00605";
const BLUE = "#0598f4";

export const DITHER_LAYERS: Readonly<Record<DitherTone, ReadonlyArray<DitherLayer>>> = {
  red: [{ color: RED }],
  blue: [{ color: BLUE }],
  split: [
    { color: RED, clip: "inset(0 50% 0 0)" },
    { color: BLUE, clip: "inset(0 0 0 50%)" },
  ],
};

export const DITHER_BACKGROUNDS: Readonly<Record<DitherTone, string>> = {
  red: "bg-red-tint",
  blue: "bg-blue-tint",
  split: "bg-split",
};

export const DITHER_SHADER = {
  colorBack: "#00000000",
  shape: "wave",
  type: "4x4",
  size: 2.9,
  scale: 0.53,
  speed: 0.5,
  fit: "cover",
  maxPixelCount: 1_500_000,
} as const;

export const DITHER_MARGIN = "150px";
