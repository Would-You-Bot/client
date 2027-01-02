export type DitherTone = "red" | "blue" | "split";

export interface DitherLayer {
  readonly color: string;
  readonly clip?: string;
}
