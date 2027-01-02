import type { Language } from "@would-you/domain";

export interface StyleRules {
  readonly formalAddress: RegExp;
  readonly ratherOpening: RegExp;
  readonly or: RegExp;
  readonly mostLikelyOpening: RegExp;
}

export const STYLE: Readonly<Record<Language, StyleRules>> = {
  en_EN: {
    formalAddress: /(?!)/,
    ratherOpening: /^Would you rather /,
    or: /(?<!\p{L})or(?!\p{L})/gu,
    mostLikelyOpening: /^Who's most likely to /,
  },
  de_DE: {
    formalAddress:
      /\b(?:Haben|Sind|Würden|Können|Möchten|Glauben|Hätten|Wollen) Sie\b|\bwenn Sie\b|\bIhnen\b/,
    ratherOpening:
      /^(?:Würdest du(?: dich| dir)? lieber|Hättest du lieber|Wärst du lieber|Wäre es dir lieber, wenn) /,
    or: /(?<!\p{L})oder(?!\p{L})/gu,
    mostLikelyOpening: /^Wer würde (?:sich |es )?am ehesten /,
  },
  es_ES: {
    formalAddress: /\b(?:ustede?s?|preferiría|le gustaría|vosotros|vuestr[oa]s?)\b/i,
    ratherOpening: /^¿(?:Te )?[Pp]referirías /,
    or: /(?<!\p{L})[ou](?!\p{L})/gu,
    mostLikelyOpening: /^¿Quién es más probable que /,
  },
  fr_FR: {
    formalAddress: /(?<!rendez-)\b(?:vous|votre|vos)\b/i,
    ratherOpening: /^Préférerais-tu /,
    or: /(?<!\p{L})ou(?!\p{L})/gu,
    mostLikelyOpening: /^Qui est le plus susceptible (?:de (?![aeiouyéèêàâîôûœ])|d')/,
  },
  it_IT: {
    formalAddress: /\b(?:Lei|preferirebbe|voi|vostr[oaie])\b/,
    ratherOpening: /^(?:Ti )?[Pp]referiresti /,
    or: /(?<!\p{L})(?:od?|oppure)(?!\p{L})/gu,
    mostLikelyOpening: /^Chi è più probabile che /,
  },
};
