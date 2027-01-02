import { TWO_TRUTHS_STATEMENTS, type TwoTruthsRound } from "@would-you/domain";
import { type APIMessage, type APIMessageTopLevelComponent, ComponentType } from "discord-api-types/v10";
import { STATEMENT_EMOJIS } from "../constants/two-truths.ts";
import type { ShownRound, StatementProblem, Statements } from "../types/two-truths.ts";

const INVISIBLE = /[\p{Cc}\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/gu;
const LINK = /\w:\/\/|\bwww\.|\bdiscord(?:app)?\.(?:gg|com)\b|\bdsc\.gg\b/i;
const MARKDOWN = /[\\_*~`|<>[\]()]/g;
const NOT_ALPHANUMERIC = /[^\p{L}\p{N}]/gu;

export const cleanStatement = (value: string): string =>
  value.normalize("NFC").replace(INVISIBLE, " ").replace(/\s+/g, " ").trim();

export const escapeStatement = (value: string): string => value.replace(MARKDOWN, "\\$&");

const comparable = (statement: string): string => {
  const lower = statement.toLowerCase();
  return lower.replace(NOT_ALPHANUMERIC, "") || lower;
};

export const statementProblem = (statements: Statements): StatementProblem | null => {
  if (statements.includes("") || new Set(statements.map(comparable)).size < statements.length)
    return "TwoTruths.error.different";
  return statements.some((statement) => LINK.test(statement)) ? "TwoTruths.error.links" : null;
};

export const canReveal = (round: TwoTruthsRound, userId: string, now: number): boolean =>
  round.authorId === userId || isOver(round, now);

export const isOver = ({ revealedAt, revealsAt }: TwoTruthsRound, now: number): boolean =>
  revealedAt !== null || revealsAt.getTime() <= now;

const textsOf = (components: ReadonlyArray<APIMessageTopLevelComponent>): ReadonlyArray<string> =>
  components
    .flatMap((component) => (component.type === ComponentType.Container ? component.components : []))
    .flatMap((component) => (component.type === ComponentType.Section ? component.components : [component]))
    .flatMap((component) => (component.type === ComponentType.TextDisplay ? [component.content] : []));

export const shownRound = (message: APIMessage): ShownRound | null => {
  const lines = [message.embeds[0]?.description ?? "", ...textsOf(message.components ?? [])]
    .join("\n")
    .split("\n");
  const [first, second, third] = TWO_TRUTHS_STATEMENTS.map((number) => {
    const start = `${STATEMENT_EMOJIS[number]} `;
    return lines.find((line) => line.startsWith(start))?.slice(start.length);
  });
  return first === undefined || second === undefined || third === undefined
    ? null
    : { statements: [first, second, third], author: message.interaction_metadata?.user ?? null };
};
