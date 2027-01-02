import type { QuestionMode } from "@would-you/domain";
import type { MessageBody } from "../types/message.ts";
import { gameMessage } from "../utils/game-message.ts";
import type { DrawnQuestion } from "../utils/questions.ts";

const capitalize = (value: string) => `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;

export const dailyMessage = (
  question: DrawnQuestion,
  mode: QuestionMode,
  roleId: string | null,
): MessageBody => ({
  ...gameMessage({
    description: question.formatted,
    footer: { text: `Daily Message | Type: ${capitalize(mode)} | ID: ${question.id}` },
  }),
  ...(roleId === null ? {} : { content: `<@&${roleId}>` }),
  allowed_mentions: { parse: [], roles: roleId === null ? [] : [roleId] },
});
