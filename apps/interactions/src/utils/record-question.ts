import { QuestionMessages } from "@would-you/database";
import type { QuestionMessageRecord } from "@would-you/domain";
import { Effect } from "effect";
import type { DrawnQuestion } from "./questions.ts";

type Occasion = Pick<QuestionMessageRecord, "id" | "place" | "guildId" | "channelId" | "messageId">;

export const recordQuestion = Effect.fn("recordQuestion")(
  function* ({ custom, id: questionId, language, type }: DrawnQuestion, occasion: Occasion) {
    yield* (yield* QuestionMessages).record({ ...occasion, questionId, custom, language, type });
  },
  Effect.catch((error) => Effect.logWarning("A sent question could not be counted", error)),
);
