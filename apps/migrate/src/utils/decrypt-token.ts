import { createDecipheriv, pbkdf2 } from "node:crypto";
import { promisify } from "node:util";

const SALT_LENGTH = 64;
const IV_LENGTH = 16;
const TAG_LENGTH = 16;
const ITERATIONS = 100_000;

const deriveKey = promisify(pbkdf2);

export const isEncryptedToken = (token: string): boolean =>
  token.length > 2 * (SALT_LENGTH + IV_LENGTH + TAG_LENGTH) && /^[0-9a-f]+$/.test(token);

export const decryptToken = async (token: string, secret: string): Promise<string> => {
  const data = Buffer.from(token, "hex");
  const ivEnd = SALT_LENGTH + IV_LENGTH;
  const tagEnd = ivEnd + TAG_LENGTH;
  const key = await deriveKey(secret, data.subarray(0, SALT_LENGTH), ITERATIONS, 32, "sha512");
  const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(SALT_LENGTH, ivEnd));
  decipher.setAuthTag(data.subarray(ivEnd, tagEnd));
  return Buffer.concat([decipher.update(data.subarray(tagEnd)), decipher.final()]).toString("utf8");
};
