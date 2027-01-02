import { VOTE_TYPES } from "@would-you/domain";
import type { MongoDocument } from "../types/mongo-document.ts";
import type { Note, Rows, Transformed } from "../types/rows.ts";
import { createdAt } from "../utils/created-at.ts";
import { documentOf, listOf, oneOf, textOf, textOrNull } from "../utils/values.ts";

export const transformVote = (document: MongoDocument): Transformed => {
  const voteId = textOf(document.id);
  const votes = documentOf(document.votes);
  const entries = new Map<string, Rows["voteEntries"]>();
  const notes: Array<Note> = [];
  for (const [field, option] of [
    ["op_one", "one"],
    ["op_two", "two"],
  ] as const) {
    for (const voter of listOf(votes[field])) {
      const userId = textOf(voter);
      if (userId === "" || entries.has(userId)) {
        notes.push({
          kind: "skipped",
          table: "voteEntries",
          reason: userId === "" ? "missing user id" : "user already voted on this question",
        });
      } else {
        entries.set(userId, { voteId, userId, option });
      }
    }
  }
  return {
    rows: {
      votes: [
        {
          id: voteId,
          guildId: textOrNull(document.guild),
          channelId: textOf(document.channel),
          type: oneOf(document.type, VOTE_TYPES, "wouldyourather"),
          question: textOrNull(document.question),
          createdAt: createdAt(document),
        },
      ],
      voteEntries: [...entries.values()],
    },
    notes,
  };
};
