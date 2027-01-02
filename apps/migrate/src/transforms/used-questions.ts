import { USED_QUESTION_FIELDS } from "../constants/legacy.ts";
import type { MongoDocument } from "../types/mongo-document.ts";
import type { Note, Rows, Transformed } from "../types/rows.ts";
import { listOf, textOf } from "../utils/values.ts";

export const transformUsedQuestions = (
  document: MongoDocument,
  knownGuilds: ReadonlySet<string>,
): Transformed => {
  const guildId = textOf(document.guildID);
  const known = knownGuilds.has(guildId);
  const rows: Array<Rows["usedQuestions"]> = [];
  const notes: Array<Note> = [];
  for (const [field, type, custom] of USED_QUESTION_FIELDS) {
    const seen = new Set<string>();
    for (const value of listOf(document[field])) {
      const questionId = textOf(value);
      if (!known || questionId === "" || seen.has(questionId)) {
        const reason = known ? "repeated or empty question id" : "server has no profile";
        notes.push({ kind: "skipped", table: "usedQuestions", reason });
      } else {
        seen.add(questionId);
        rows.push({ guildId, type, custom, questionId });
      }
    }
  }
  return { rows: { usedQuestions: rows }, notes };
};
