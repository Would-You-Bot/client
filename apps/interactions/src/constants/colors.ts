export const COLORS = {
  brand: 0x0598f6,
  joined: 0x0598f4,
  info: 0x0091ff,
  success: 0x57f287,
  danger: 0xf00505,
  red: 0xf00605,
  left: 0xf00704,
  warning: 0xfecc00,
  neutral: 0x2b2d31,
  pink: 0xff3366,
} as const;

export type Tone = "info" | "success" | "danger" | "warning" | "neutral";
