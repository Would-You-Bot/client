import type { Language, QuestionType } from "@would-you/domain";

interface Prefix {
  readonly text: string;
  readonly variants: ReadonlyArray<string>;
}

const PREFIXES: Readonly<Partial<Record<QuestionType, Readonly<Record<Language, Prefix>>>>> = {
  wouldyourather: {
    en_EN: { text: "Would you rather", variants: ["would you rather"] },
    de_DE: { text: "Würdest du eher", variants: ["würdest du eher", "wuerdest du eher"] },
    es_ES: { text: "Preferirías", variants: ["preferirías", "preferirias"] },
    fr_FR: { text: "Préfères-tu", variants: ["préfères-tu", "preferes-tu"] },
    it_IT: { text: "Preferiresti", variants: ["preferiresti"] },
  },
  neverhaveiever: {
    en_EN: { text: "Never have I ever", variants: ["never have i ever"] },
    de_DE: { text: "Niemals habe ich", variants: ["niemals habe ich"] },
    es_ES: { text: "Nunca he", variants: ["nunca he"] },
    fr_FR: { text: "Jamais je", variants: ["jamais je"] },
    it_IT: { text: "Non ho mai", variants: ["non ho mai"] },
  },
  wwyd: {
    en_EN: { text: "What would you do", variants: ["what would you do"] },
    de_DE: { text: "Was würdest du tun", variants: ["was würdest du tun", "was wuerdest du tun"] },
    es_ES: { text: "Qué harías", variants: ["qué harías", "que harias"] },
    fr_FR: { text: "Que ferais-tu", variants: ["que ferais-tu"] },
    it_IT: { text: "Cosa faresti", variants: ["cosa faresti"] },
  },
  mostlikelyto: {
    en_EN: { text: "Who's most likely to", variants: ["most likely to"] },
    de_DE: { text: "Wer würde am ehesten", variants: ["am ehesten"] },
    es_ES: { text: "¿Quién es más probable que", variants: ["más probable que", "mas probable que"] },
    fr_FR: { text: "Qui est le plus susceptible de", variants: ["plus susceptible d"] },
    it_IT: { text: "Chi è più probabile che", variants: ["più probabile che", "piu probabile che"] },
  },
};

export const suggestPrefix = (type: QuestionType, language: Language, question: string): string | null => {
  const prefix = PREFIXES[type]?.[language];
  if (prefix === undefined) return null;
  const lower = question.toLowerCase();
  return prefix.variants.some((variant) => lower.includes(variant)) ? null : `${prefix.text} ${question}`;
};
