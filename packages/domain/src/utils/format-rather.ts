import { LANGUAGES } from "../constants/languages.ts";
import { RATHER_GRAMMAR } from "../constants/rather.ts";
import type { Language } from "../schemas/primitives.ts";
import type { RatherGrammar } from "../types/rather.ts";

interface Connector {
  readonly start: number;
  readonly end: number;
}

interface Options {
  readonly first: string;
  readonly second: string;
}

const CLOSE_TOGETHER = 30;
const GERMAN_QUOTE = /„[^“”]*[“”]/g;
const TEXT_AFTER_QUESTION = /^(.*?)\s*[?？]\s*(\S.*)$/s;

const isEnclosed = (text: string, index: number): boolean => {
  const before = text.slice(0, index).replace(GERMAN_QUOTE, "");
  const count = (pattern: RegExp) => before.match(pattern)?.length ?? 0;
  return count(/[([]/g) > count(/[)\]]/g) || count(/[“«„]/g) > count(/[”»]/g) || count(/"/g) % 2 === 1;
};

const joinsFixedPair = (text: string, { end, start }: Connector, language: Language): boolean => {
  const before = text.slice(0, start).toLowerCase();
  const after = text.slice(end).toLowerCase();
  const joins = (left: string, right: string) =>
    new RegExp(`(?<!\\p{L})${left}$`, "u").test(before) && new RegExp(`^${right}(?!\\p{L})`, "u").test(after);
  return RATHER_GRAMMAR[language].fixedPairs.some(
    ([left, right]) => joins(left, right) || joins(right, left),
  );
};

const findConnectors = (text: string, language: Language): ReadonlyArray<Connector> =>
  [...text.matchAll(RATHER_GRAMMAR[language].connector)]
    .map(({ 0: match, index }) => ({ start: index, end: index + match.length }))
    .filter((connector) => !isEnclosed(text, connector.start) && !joinsFixedPair(text, connector, language));

const repeatsTheStart = (text: string, { end }: Connector, firstConnector: Connector): boolean => {
  const words = text.slice(end).toLowerCase().split(/\s+/).slice(0, 2);
  return (
    words.length === 2 &&
    ` ${text.slice(0, firstConnector.start).toLowerCase()} `.includes(` ${words.join(" ")} `)
  );
};

const mostCentral = (text: string, connectors: ReadonlyArray<Connector>): Connector | undefined => {
  const closeToPrevious = connectors.findLast(({ start }, index) => {
    const previous = connectors[index - 1];
    return previous !== undefined && start - previous.start <= CLOSE_TOGETHER;
  });
  if (closeToPrevious !== undefined) return closeToPrevious;
  const distance = ({ end, start }: Connector) => Math.abs(start + end - text.length);
  return connectors.toSorted((a, b) => distance(a) - distance(b))[0];
};

const chooseConnector = (text: string, connectors: ReadonlyArray<Connector>): Connector | undefined => {
  const [firstConnector] = connectors;
  if (firstConnector === undefined || connectors.length === 1) return firstConnector;
  const afterComma = connectors.filter(({ start }) => text[start - 1] === ",");
  if (afterComma.length > 0) return mostCentral(text, afterComma);
  const parallel = connectors.filter((connector) => repeatsTheStart(text, connector, firstConnector));
  return mostCentral(text, parallel.length > 0 ? parallel : connectors);
};

const cleanOption = (value: string): string => {
  const cleaned = value.replace(/^[\s,;:.]+|[\s,;.?!]+$/g, "");
  return `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}`;
};

const splitOptions = (text: string, language: Language): Options | null => {
  const connector = chooseConnector(text, findConnectors(text, language));
  if (connector === undefined) return null;
  const first = cleanOption(text.slice(0, connector.start));
  const second = cleanOption(text.slice(connector.end).replace(RATHER_GRAMMAR[language].repeatedOpening, ""));
  return first === "" || second === "" ? null : { first, second };
};

const withoutOpening = (text: string, { opening }: RatherGrammar): string => {
  const match = opening.exec(text);
  if (match === null) return text;
  const object = match.groups?.object;
  const choices = text.slice(match[0].length);
  return object === undefined ? choices : `${object} ${choices}`;
};

const splitQuestion = (question: string, language: Language): Options | null => {
  const text = question.replace(/^[\s¿¡]+|[\s?？!]+$/g, "");
  const spoken = [language, ...LANGUAGES].find((candidate) => RATHER_GRAMMAR[candidate].opening.test(text));
  const choices = spoken === undefined ? text : withoutOpening(text, RATHER_GRAMMAR[spoken]);
  for (const candidate of new Set([spoken ?? language, language, ...LANGUAGES])) {
    const options = splitOptions(choices, candidate);
    if (options !== null) return options;
  }
  return null;
};

const formatOptions = ({ first, second }: Options, orWord: string): string =>
  `1️⃣ ${first}\n${orWord}\n2️⃣ ${second}`;

export const formatRatherQuestion = (question: string, language: Language, orWord: string): string | null => {
  const [, beforeNote, note] = TEXT_AFTER_QUESTION.exec(question.trim()) ?? [];
  const noted = beforeNote === undefined ? null : splitQuestion(beforeNote, language);
  if (noted !== null) return `${formatOptions(noted, orWord)}\n-# ${note}`;
  const options = splitQuestion(question, language);
  return options === null ? null : formatOptions(options, orWord);
};
