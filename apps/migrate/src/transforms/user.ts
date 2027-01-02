import { LANGUAGES } from "@would-you/domain";
import { USER_STAT_FIELDS } from "../constants/legacy.ts";
import type { MongoDocument } from "../types/mongo-document.ts";
import type { Note, Rows, Transformed } from "../types/rows.ts";
import { createdAt } from "../utils/created-at.ts";
import { booleanOf, documentOf, integerOf, isMissing, oneOf, textOf } from "../utils/values.ts";

const statRows = (userId: string, document: MongoDocument): ReadonlyArray<Rows["userGameStats"]> =>
  USER_STAT_FIELDS.flatMap(([field, game]) => {
    const stats = documentOf(document[field]);
    const used = documentOf(stats.used);
    const row = {
      userId,
      game,
      commandUses: integerOf(used.command, 0),
      replayUses: integerOf(used.replay, 0),
      yesVotes: integerOf(stats.yes, 0),
      noVotes: integerOf(stats.no, 0),
    };
    return row.commandUses + row.replayUses + row.yesVotes + row.noVotes === 0 ? [] : [row];
  });

export const transformUser = (document: MongoDocument): Transformed => {
  const userId = textOf(document.userID);
  if (userId === "") {
    return {
      rows: {},
      notes: [{ kind: "skipped", table: "users", reason: "missing user id" }],
    };
  }
  const notes: ReadonlyArray<Note> = ["language", "votePrivacy"]
    .filter((field) => isMissing(document[field]))
    .map((field) => ({ kind: "filled", table: "users", reason: field }));
  return {
    rows: {
      users: [
        {
          userId,
          language: oneOf(document.language, LANGUAGES, "en_EN"),
          votePrivacy: booleanOf(document.votePrivacy),
          higherLowerHighscore: integerOf(documentOf(document.higherlower).highscore, 0),
          createdAt: createdAt(document),
        },
      ],
      userGameStats: statRows(userId, document),
    },
    notes,
  };
};
