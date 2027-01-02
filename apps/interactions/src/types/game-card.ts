import type { Row } from "../utils/components.ts";

export interface GameCard {
  readonly title?: string;
  readonly description?: string;
  readonly color?: number;
  readonly image?: string;
  readonly footer?: { readonly text: string; readonly icon?: string };
  readonly timestamp?: boolean;
  readonly rows?: ReadonlyArray<Row>;
}
