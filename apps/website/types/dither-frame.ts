export interface DitherFrame {
  readonly pixels: Uint32Array;
  readonly columns: number;
  readonly rows: number;
  readonly depth: number;
  readonly color: number;
  readonly time: number;
}
