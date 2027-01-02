import { LANGUAGES } from "../constants/languages.ts";
import type { Language } from "../schemas/primitives.ts";

const prefixes: RegExp[] = [
  /^would you rather[:\s]+/i,
  /^(?:würdest du eher|würdest du lieber|wuerdest du eher|wuerdest du lieber|wäre es dir lieber,?|waere es dir lieber,?|möchtest du lieber|moechtest du lieber)\s*/i,
  /^¿?\s*preferirías\s+/i,
  /^(?:préférez-vous|préféreriez-vous|préfères-tu|tu préfères)\s+/i,
  /^(?:preferisci|preferiresti)\s+/i,
];

const connectors: Record<Language, RegExp> = {
  en_EN: /\s+or\s+/gi,
  de_DE: /\s+oder\s+/gi,
  es_ES: /\s+(?:o|u),?\s+/gi,
  fr_FR: /\s+ou,?\s+/gi,
  it_IT: /\s+(?:o|oppure),?\s+/gi,
};

const stopPhrases: Record<Language, RegExp> = {
  en_EN:
    /(above|below|more|less|over|under|when|where|yes|no|right|wrong|now|never|sooner|later)\s+or\s+(above|below|more|less|over|under|when|where|yes|no|right|wrong|now|never|sooner|later)/gi,
  de_DE:
    /(über-?|unter-?|überdurchschnittlich|unterdurchschnittlich)\s+oder\s+(über-?|unter-?|überdurchschnittlich|unterdurchschnittlich)/gi,
  es_ES: /(por encima|por debajo|más|menos)\s+(?:o|u)\s+(por encima|por debajo|más|menos)/gi,
  fr_FR: /(au-dessus|en dessous|plus|moins)\s+ou\s+(au-dessus|en dessous|plus|moins)/gi,
  it_IT: /(al di sopra|al di sotto|più|meno)\s+(?:o|oppure)\s+(al di sopra|al di sotto|più|meno)/gi,
};

interface ConnectorMatch {
  index: number;
  length: number;
}

function inParens(text: string, index: number) {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    if (text[i] === "(" || text[i] === "[") depth++;
    else if (text[i] === ")" || text[i] === "]") depth = Math.max(0, depth - 1);
  }
  return depth > 0;
}

function connectorMatches(text: string, pattern: RegExp) {
  const regex = new RegExp(pattern.source, pattern.flags);
  const matches: ConnectorMatch[] = [];
  for (const match of text.matchAll(regex)) {
    matches.push({ index: match.index, length: match[0].length });
  }
  return matches;
}

function stopIndices(text: string, language: Language) {
  const stops = new Set<number>();
  const stopRegex = new RegExp(stopPhrases[language].source, "gi");
  const connectorRegex = new RegExp(connectors[language].source, "i");
  for (const match of text.matchAll(stopRegex)) {
    const inner = connectorRegex.exec(match[0]);
    if (inner) stops.add(match.index + inner.index);
  }
  return stops;
}

function cleanOption(value: string) {
  return value
    .trim()
    .replace(/^[,;:.\s]+/, "")
    .replace(/[,;.\s]+$/, "")
    .trim();
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function chooseConnector(text: string, candidates: ConnectorMatch[]) {
  const clustered = candidates.findLast((candidate, index) => {
    const previous = candidates[index - 1];
    return previous !== undefined && candidate.index - previous.index <= 30;
  });
  if (clustered !== undefined) return clustered;
  const middle = text.length / 2;
  const distance = ({ index, length }: ConnectorMatch) => Math.abs(index + length / 2 - middle);
  return candidates.toSorted((a, b) => distance(a) - distance(b))[0];
}

export function formatRatherQuestion(question: string, language: Language, orWord: string): string | null {
  let text = question.trim();
  const prefix = prefixes.find((candidate) => candidate.test(text));
  if (prefix !== undefined) text = text.replace(prefix, "").trim();
  text = text
    .replace(/^[¿¡\s]+/, "")
    .replace(/[\s?¿!]+$/, "")
    .trim();
  if (!text) return null;

  for (const candidateLanguage of new Set([language, ...LANGUAGES])) {
    const stops = stopIndices(text, candidateLanguage);
    const candidates = connectorMatches(text, connectors[candidateLanguage]).filter(
      (match) => !inParens(text, match.index) && !stops.has(match.index),
    );
    const chosen = chooseConnector(text, candidates);
    if (chosen === undefined) continue;

    const first = cleanOption(text.slice(0, chosen.index));
    const second = cleanOption(text.slice(chosen.index + chosen.length));
    if (!first || !second) continue;

    return `1️⃣ ${capitalize(first)}\n${orWord}\n2️⃣ ${capitalize(second)}`;
  }

  return null;
}
