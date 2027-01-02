import type { Row } from "../utils/components.ts";

export type CardFormat = "embed" | "v2";

export interface GameCardContent {
  readonly title?: string;
  readonly description?: string;
  readonly color?: number;
  readonly image?: string;
  readonly picture?: Buffer;
  readonly footer?: { readonly text: string; readonly icon?: string };
  readonly timestamp?: boolean;
  readonly card?: { readonly title?: string; readonly thumbnail?: string };
  readonly rows?: ReadonlyArray<Row>;
}
