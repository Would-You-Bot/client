const WIDTH = 1200;
const GAP = 12;

export const LAYOUT = {
  width: WIDTH,
  height: 820,
  gap: GAP,
  columnWidth: (WIDTH - GAP) / 2,
  photoHeight: 450,
  textPadding: 32,
  nameCenter: 542,
  valueCenter: 682,
  captionCenter: 766,
  versusRadius: 58,
  scoreTop: 24,
} as const;

export const IMAGE_COLORS = {
  background: "#1E1F22",
  panel: "#111214",
  badge: "#111214",
  text: "#FFFFFF",
  caption: "#C9CBD1",
  value: "#FCFF5B",
  photoShade: "rgba(0, 0, 0, 0.12)",
} as const;

export const NAME_FITS = [
  { lines: 1, largest: 64, smallest: 52 },
  { lines: 2, largest: 58, smallest: 46 },
  { lines: 3, largest: 46, smallest: 24 },
] as const;

export const PORTRAIT_FOCUS = 0.2;

export const PICTURE_QUALITY = 88;
