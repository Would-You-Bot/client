import type { MongoDocument } from "../types/mongo-document.ts";
import type { Transformed } from "../types/rows.ts";
import { questionTypeOf } from "../utils/question-type.ts";
import { documentOf, textOf, textOrNull } from "../utils/values.ts";

const TRANSLATED_LANGUAGES = ["de", "es", "fr", "it"] as const;

export const transformQuestion = (document: MongoDocument): Transformed => {
  const id = textOf(document.id);
  const type = questionTypeOf(document.type);
  const question = textOf(document.question);
  if (id === "" || type === null || question === "") {
    return {
      rows: {},
      notes: [{ kind: "skipped", table: "questions", reason: "missing id, type or question" }],
    };
  }
  const source = documentOf(document.translations);
  const translations = Object.fromEntries(
    TRANSLATED_LANGUAGES.flatMap((language) => {
      const text = textOrNull(source[language]);
      return text === null ? [] : [[language, text]];
    }),
  );
  return { rows: { questions: [{ id, type, question, translations }] }, notes: [] };
};
