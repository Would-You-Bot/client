import type { Language, Question } from "@would-you/domain";

const translationKeys = { en_EN: null, de_DE: "de", es_ES: "es", fr_FR: "fr", it_IT: "it" } as const;

export const questionText = (
  question: Pick<Question, "question" | "translations">,
  language: Language,
): string => {
  const key = translationKeys[language];
  return (key === null ? null : question.translations[key]) || question.question;
};
