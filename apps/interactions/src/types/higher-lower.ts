import type { HigherLowerItem } from "@would-you/domain";

export interface HigherLowerRound {
  readonly previous: HigherLowerItem;
  readonly current: HigherLowerItem;
}

export interface HigherLowerPicture extends HigherLowerRound {
  readonly score: number;
  readonly revealed: boolean;
}
