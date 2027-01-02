import { fileURLToPath } from "node:url";
import { DATA_DIRECTORY } from "../constants/files.ts";

export const FONTS = {
  "Poppins-Black": "Poppins-Black.ttf",
  "Poppins-Bold": "Poppins-Bold.ttf",
  "Poppins-SemiBold": "Poppins-SemiBold.ttf",
  "Poppins-Medium": "Poppins-Medium.ttf",
} as const;

export type FontName = keyof typeof FONTS;

export const fontPath = (name: FontName): string =>
  fileURLToPath(new URL(`fonts/${FONTS[name]}`, DATA_DIRECTORY));
