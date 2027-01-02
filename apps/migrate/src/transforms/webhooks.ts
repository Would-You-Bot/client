import type { MongoDocument } from "../types/mongo-document.ts";
import type { Note, Rows, Transformed } from "../types/rows.ts";
import { decryptToken, isEncryptedToken } from "../utils/decrypt-token.ts";
import { integerOf, textOf, textOrNull } from "../utils/values.ts";

const readToken = async (token: string, encryptionKey: string | null): Promise<string | null> => {
  if (!isEncryptedToken(token)) return token;
  if (encryptionKey === null) return null;
  return decryptToken(token, encryptionKey).catch(() => null);
};

export const transformWebhooks = async (
  documents: ReadonlyArray<MongoDocument>,
  encryptionKey: string | null,
): Promise<Transformed> => {
  const newestFirst = documents.toSorted(
    (left, right) => integerOf(right.lastUsageTimestamp, 0) - integerOf(left.lastUsageTimestamp, 0),
  );
  const rows = new Map<string, Rows["channelWebhooks"]>();
  const notes: Array<Note> = [];
  for (const document of newestFirst) {
    const channelId = textOf(document.channelId);
    const webhookId = textOf(document.webhookId);
    const token = await readToken(textOf(document.webhookToken), encryptionKey);
    const skip = (reason: string) => notes.push({ kind: "skipped", table: "channelWebhooks", reason });
    if (token === null) {
      skip("token could not be decrypted, the bot creates a new webhook when it needs one");
    } else if (channelId === "" || webhookId === "" || token === "") {
      skip("missing channel, webhook id or token");
    } else if (rows.has(channelId)) {
      skip("older webhook of the same channel");
    } else {
      rows.set(channelId, {
        channelId,
        guildId: textOrNull(document.guildId),
        webhookId,
        webhookToken: token,
      });
    }
  }
  return { rows: { channelWebhooks: [...rows.values()] }, notes };
};
