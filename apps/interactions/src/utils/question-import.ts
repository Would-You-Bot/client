import {
  CUSTOM_QUESTIONS_PER_TYPE,
  type CustomQuestion,
  QUESTION_TYPES,
  type QuestionType,
} from "@would-you/domain";
import { Option, Schema } from "effect";
import { MAX_CUSTOM_QUESTION_LENGTH } from "../constants/questions.ts";

const Entry = Schema.Struct({
  question: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_CUSTOM_QUESTION_LENGTH)),
  id: Schema.optionalKey(Schema.NullOr(Schema.Union([Schema.String, Schema.Number]))),
});
const entries = Schema.optionalKey(Schema.Array(Entry).check(Schema.isMinLength(1)));

const ImportFile = Schema.Struct({
  wouldyourather: entries,
  neverhaveiever: entries,
  truth: entries,
  dare: entries,
  wwyd: entries,
  topic: entries,
  mostlikelyto: entries,
});

const decode = Schema.decodeUnknownOption(ImportFile);

export type ImportPlan =
  | { readonly problem: "wyCustom.error.import.att3" | "wyCustom.error.import.att4" }
  | { readonly questions: ReadonlyArray<CustomQuestion>; readonly limited: ReadonlyArray<QuestionType> };

interface ImportTarget {
  readonly guildId: string;
  readonly existing: ReadonlyArray<CustomQuestion>;
  readonly unlimited: boolean;
}

const isEmpty = (content: unknown): boolean =>
  content === null || (typeof content === "object" && Object.keys(content).length === 0);

export const planImport = (content: unknown, { existing, guildId, unlimited }: ImportTarget): ImportPlan => {
  if (isEmpty(content)) return { problem: "wyCustom.error.import.att3" };
  const file = Option.getOrNull(decode(content));
  if (file === null || QUESTION_TYPES.every((type) => file[type] === undefined)) {
    return { problem: "wyCustom.error.import.att4" };
  }
  const known = new Set(existing.map(({ id }) => id));
  const limited: QuestionType[] = [];
  const questions = QUESTION_TYPES.flatMap((type) => {
    const added = (file[type] ?? []).flatMap(({ id, question }): CustomQuestion[] => {
      const questionId = id == null || id === "" ? crypto.randomUUID() : String(id);
      if (known.has(questionId)) return [];
      known.add(questionId);
      return [{ guildId, id: questionId, type, question }];
    });
    const room = unlimited
      ? added.length
      : Math.max(0, CUSTOM_QUESTIONS_PER_TYPE - existing.filter((question) => question.type === type).length);
    if (added.length > room) limited.push(type);
    return added.slice(0, room);
  });
  return { questions, limited };
};

export const exportQuestions = (questions: ReadonlyArray<CustomQuestion>) =>
  Object.fromEntries(
    QUESTION_TYPES.map((type) => [
      type,
      questions.filter((entry) => entry.type === type).map(({ id, question }) => ({ question, id })),
    ]).filter(([, group]) => group !== undefined && group.length > 0),
  );
