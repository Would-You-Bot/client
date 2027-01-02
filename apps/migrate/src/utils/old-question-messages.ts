import { questionText } from "@would-you/content";
import { LANGUAGES, type Language, type Question } from "@would-you/domain";
import { DISCORD_EPOCH_MS, PAGE_MARGIN_MS, PAGE_SIZE } from "../constants/question-import.ts";
import type { DiscordMessage } from "../schemas/discord-message.ts";
import type { FoundQuestion, VotedMessage } from "../types/question-import.ts";

const VOTE_ID = /"(?:voting|result)_([^_"]+)/g;
const QUESTION_ID = /\| ID: (\S+)\s*$/;

export const snowflakeAt = (time: number) => String((BigInt(time) - DISCORD_EPOCH_MS) << 22n);
export const timeOf = (snowflake: string) => Number((BigInt(snowflake) >> 22n) + DISCORD_EPOCH_MS);

const voteIdsOf = ({ components }: DiscordMessage) =>
  [...JSON.stringify(components ?? []).matchAll(VOTE_ID)].map(([, id = ""]) => id);

const normalized = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const languageOf = (text: string, question: Question): Language | undefined => {
  const shown = normalized(text);
  return LANGUAGES.find((language) => shown.includes(normalized(questionText(question, language))));
};

export const findQuestions = (
  messages: ReadonlyArray<DiscordMessage>,
  votes: ReadonlyArray<VotedMessage>,
  questions: ReadonlyMap<string, Question>,
): ReadonlyArray<FoundQuestion> => {
  const messageByVote = new Map(
    messages.flatMap((message) => voteIdsOf(message).map((id) => [id, message] as const)),
  );
  return votes.flatMap((vote) => {
    const embed = messageByVote.get(vote.id)?.embeds[0];
    const question = questions.get(QUESTION_ID.exec(embed?.footer?.text ?? "")?.[1] ?? "");
    if (question === undefined) return [];
    const language = languageOf(embed?.description ?? "", question) ?? vote.language ?? "en_EN";
    return [{ vote, question, language }];
  });
};

export const votesAfterPage = (
  messages: ReadonlyArray<DiscordMessage>,
  votes: ReadonlyArray<VotedMessage>,
): ReadonlyArray<VotedMessage> => {
  if (messages.length < PAGE_SIZE) return [];
  const newest = Math.max(...messages.map(({ id }) => timeOf(id)));
  const seen = new Set(messages.flatMap(voteIdsOf));
  const rest = votes.filter(({ id, sentAt }) => !seen.has(id) && sentAt.getTime() + PAGE_MARGIN_MS > newest);
  return rest.length === votes.length ? rest.slice(1) : rest;
};
