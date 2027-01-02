import type { StatementNumber } from "@would-you/domain";

export const MAX_STATEMENT_LENGTH = 200;
export const TWO_TRUTHS_ID = "twotruths";
export const GUESS_PREFIX = "twotruths_guess_";
export const REVEAL_PREFIX = "twotruths_reveal_";
export const STATEMENT_FIELDS = { first: "truthOne", second: "truthTwo", lie: "lie" } as const;
export const STATEMENT_EMOJIS: Readonly<Record<StatementNumber, string>> = { 1: "1️⃣", 2: "2️⃣", 3: "3️⃣" };
export const REVEAL_BATCH_SIZE = 200;
export const REVEAL_CONCURRENCY = 4;
