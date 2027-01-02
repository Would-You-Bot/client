import { questionText, translate } from "@would-you/content";
import { Guilds, Questions } from "@would-you/database";
import {
  formatRatherQuestion,
  type Guild,
  type Language,
  type QuestionMode,
  type QuestionType,
} from "@would-you/domain";
import { Effect } from "effect";

const MAX_QUESTION_LENGTH = 1900;

interface QuestionRequest {
  readonly type: QuestionType;
  readonly guild: Guild | null;
  readonly language: Language;
  readonly mode: QuestionMode;
  readonly avoidRepeats: boolean;
}

export interface DrawnQuestion {
  readonly id: string;
  readonly type: QuestionType;
  readonly custom: boolean;
  readonly language: Language;
  readonly question: string;
  readonly split: string | null;
  readonly formatted: string;
}

export const channelMode = Effect.fn("questions.channelMode")(function* (
  guild: Guild | null,
  channelId: string,
) {
  if (guild === null) return "regular";
  if (guild.welcomeEnabled && guild.welcomeChannelId === channelId) return guild.welcomeType;
  const modes = yield* (yield* Guilds).channelModes(guild.guildId);
  return modes.find((mode) => mode.channelId === channelId)?.questionMode ?? guild.questionMode;
});

export const drawQuestion = Effect.fn("questions.draw")(function* ({
  avoidRepeats,
  guild,
  language,
  mode,
  type,
}: QuestionRequest) {
  const picked = yield* (yield* Questions).pick({
    type,
    source: mode,
    guildId: guild?.guildId ?? null,
    avoidRepeats,
  });
  if (picked === null) return null;
  const question = questionText(picked, language).slice(0, MAX_QUESTION_LENGTH);
  const split =
    guild?.wyrSplit && type === "wouldyourather"
      ? formatRatherQuestion(question, language, translate(language, "Rather.embed.uselessname2"))
      : null;
  return {
    id: picked.id,
    type,
    custom: picked.custom,
    language,
    question,
    split,
    formatted: split ?? `**${question}**`,
  } satisfies DrawnQuestion;
});
