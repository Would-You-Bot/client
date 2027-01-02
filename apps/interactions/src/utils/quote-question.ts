const MAX_QUESTION_LENGTH = 280;

const truncate = (value: string): string => {
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned.length > MAX_QUESTION_LENGTH ? `${cleaned.slice(0, MAX_QUESTION_LENGTH - 1)}…` : cleaned;
};

export const quoteQuestion = (question: string | null): ReadonlyArray<string> =>
  question === null ? [] : [`> ${truncate(question)}`, ""];
