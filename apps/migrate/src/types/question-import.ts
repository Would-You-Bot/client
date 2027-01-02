import type { Language, Question } from "@would-you/domain";
import type { DiscordMessage } from "../schemas/discord-message.ts";

export interface VotedMessage {
  readonly id: string;
  readonly sentAt: Date;
  readonly language: Language | null;
}

export interface VotedChannel {
  readonly channelId: string;
  readonly votes: ReadonlyArray<VotedMessage>;
}

export interface MessagePage {
  readonly status: number;
  readonly messages: ReadonlyArray<DiscordMessage>;
}

export interface FoundQuestion {
  readonly vote: VotedMessage;
  readonly question: Question;
  readonly language: Language;
}
