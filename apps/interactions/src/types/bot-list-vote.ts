export interface Voter {
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface BotListVote {
  readonly key: string | null;
  readonly userId: string;
  readonly voter: Voter | null;
  readonly voteUrl: string;
}
