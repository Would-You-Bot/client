export interface PreviewProfile {
  readonly author: string;
  readonly avatar: string;
  readonly color?: string;
  readonly app?: boolean;
}

export interface PreviewQuestion {
  readonly id: string;
  readonly question: string;
}

export type VoteGame = "wouldyourather" | "neverhaveiever";

export interface VoteChoice {
  readonly label: string;
  readonly emoji: string;
}
