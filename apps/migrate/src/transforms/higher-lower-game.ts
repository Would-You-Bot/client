import type { MongoDocument } from "../types/mongo-document.ts";
import type { Transformed } from "../types/rows.ts";
import { createdAt } from "../utils/created-at.ts";
import { documentOf, integerOf, listOf, textOf, textOrNull } from "../utils/values.ts";

export const transformHigherLowerGame = (document: MongoDocument): Transformed => {
  const items = documentOf(document.items);
  return {
    rows: {
      higherLowerGames: [
        {
          id: textOf(document.id),
          creatorId: textOf(document.creator),
          guildId: textOrNull(document.guild),
          score: integerOf(document.score, 0),
          currentItemId: textOf(documentOf(items.current).id),
          previousItemIds: listOf(items.history).map((item) => textOf(documentOf(item).id)),
          finished: false,
          createdAt: createdAt(document),
        },
      ],
    },
    notes: [],
  };
};
