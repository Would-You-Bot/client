import type { Language } from "../schemas/primitives.ts";
import type { RatherGrammar } from "../types/rather.ts";

export const RATHER_GRAMMAR: Readonly<Record<Language, RatherGrammar>> = {
  en_EN: {
    opening: /^(?:what\s+)?would\s+you\s+rather[\s:,]+/i,
    repeatedOpening: /^(?:would\s+you\s+)?rather\s+|^would\s+you\s+/i,
    connector: /\s+or\s+/gi,
    fixedPairs: [
      ["above", "below"],
      ["over", "under"],
      ["more", "less"],
      ["when", "where"],
      ["yes", "no"],
      ["right", "wrong"],
      ["now", "never"],
      ["sooner", "later"],
    ],
  },
  de_DE: {
    opening:
      /^(?:(?:was\s+)?(?:würdest|wuerdest|möchtest|moechtest|hättest|haettest|wärst|waerst|wärest|willst|bist|hast)\s+du(?:\s+(?<object>dich|dir|es|jemande[mn]))?|(?:wäre|waere|ist)\s+es\s+dir)(?:\s+(?:lieber|eher))?[\s:,]+/i,
    repeatedOpening:
      /^(?:(?:würdest|wuerdest|möchtest|moechtest|hättest|haettest|wärst|waerst|wärest|willst)\s+du|(?:wäre|waere|ist)\s+es\s+dir)(?:\s+(?:lieber|eher))?[\s,]+|^(?:lieber|eher)\s+/i,
    connector: /\s+oder\s+/gi,
    fixedPairs: [
      ["über", "unter"],
      ["über-", "unter-"],
      ["über-", "unterdurchschnittlich"],
      ["überdurchschnittlich", "unterdurchschnittlich"],
      ["mehr", "weniger"],
      ["ja", "nein"],
      ["richtig", "falsch"],
      ["früher", "später"],
    ],
  },
  es_ES: {
    opening: /^(?:qué\s+)?(?:te\s+|le\s+)?(?:preferir[íi]as?|prefieres?)[\s:,]+/i,
    repeatedOpening: /^(?:preferir[íi]as?|prefieres?)\s+/i,
    connector: /\s+(?:o|u),?\s+/gi,
    fixedPairs: [
      ["por encima", "por debajo"],
      ["más", "menos"],
      ["sí", "no"],
      ["tarde", "temprano"],
    ],
  },
  fr_FR: {
    opening:
      /^(?:(?:tu|vous)\s+)?pr[ée]f[éèe]r(?:erie|e|er)?(?:z|ais|s)(?:[\s-]+(?:vous|tu)(?![\p{L}]))?[\s:,]+/iu,
    repeatedOpening: /^pr[ée]f[éèe]r(?:erie|e|er)?(?:z|ais|s)[\s-]+(?:vous|tu)\s+/iu,
    connector: /\s+ou,?\s+/gi,
    fixedPairs: [
      ["au-dessus", "en dessous"],
      ["au-dessus", "au-dessous"],
      ["plus", "moins"],
      ["oui", "non"],
      ["tôt", "tard"],
    ],
  },
  it_IT: {
    opening: /^(?:cosa\s+)?prefer(?:isci|iresti|ireste|irebbe|ite)[\s:,]+/i,
    repeatedOpening: /^prefer(?:isci|iresti|ireste|irebbe|ite)\s+/i,
    connector: /\s+(?:o|oppure),?\s+/gi,
    fixedPairs: [
      ["al di sopra", "al di sotto"],
      ["più", "meno"],
      ["sì", "no"],
      ["prima", "poi"],
    ],
  },
};
