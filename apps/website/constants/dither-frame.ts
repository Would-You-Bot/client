export const FRAME_CELL_PX = 3;
export const FRAME_INTERVAL_MS = 66;
export const FRAME_WAVE = 0.55;
export const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (step) => (step + 0.5) / 16,
);
