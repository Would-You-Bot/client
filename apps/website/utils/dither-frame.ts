import { BAYER_4X4, FRAME_WAVE } from "@/constants/dither-frame";
import type { DitherFrame } from "@/types/dither-frame";

const ramp = (position: number, length: number, depth: number): number =>
  Math.min(1, Math.min(position, length - 1 - position) / depth);

export const packColor = (hex: string): number => {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
};

export const paintDitherFrame = ({ color, columns, depth, pixels, rows, time }: DitherFrame): void => {
  for (let y = 0; y < rows; y++) {
    const vertical = ramp(y, rows, depth);
    for (let x = 0; x < columns; x++) {
      const light = vertical * ramp(x, columns, depth);
      if (light === 1) {
        x = columns - 1 - x;
        continue;
      }
      const wave = Math.sin(x * 0.07 + time) + Math.sin(y * 0.09 - time * 0.8 + x * 0.02);
      const level = light + wave * FRAME_WAVE * light * (1 - light);
      pixels[y * columns + x] = level < BAYER_4X4[(y % 4) * 4 + (x % 4)] ? color : 0;
    }
  }
};
