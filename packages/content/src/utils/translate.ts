import { DEFAULT_LANGUAGE, type Language } from "@would-you/domain";
import { Predicate } from "effect";
import de from "../../data/languages/de_DE.json" with { type: "json" };
import en from "../../data/languages/en_EN.json" with { type: "json" };
import es from "../../data/languages/es_ES.json" with { type: "json" };
import fr from "../../data/languages/fr_FR.json" with { type: "json" };
import it from "../../data/languages/it_IT.json" with { type: "json" };
import type { Placeholders, TranslationKey } from "../types/translation.ts";

const dictionaries: Record<Language, unknown> = { en_EN: en, de_DE: de, es_ES: es, fr_FR: fr, it_IT: it };

const lookup = (dictionary: unknown, key: string): string | undefined => {
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, segment) => (Predicate.hasProperty(node, segment) ? node[segment] : undefined),
      dictionary,
    );
  return Predicate.isString(value) ? value : undefined;
};

export const translate = (
  language: Language,
  key: TranslationKey,
  placeholders: Placeholders = {},
): string => {
  const text = lookup(dictionaries[language], key) ?? lookup(dictionaries[DEFAULT_LANGUAGE], key) ?? key;
  return text.replace(/{(\w+)}/g, (match, name: string) => String(placeholders[name] ?? match));
};

export type Translator = (key: TranslationKey, placeholders?: Placeholders) => string;

export const translator =
  (language: Language): Translator =>
  (key, placeholders) =>
    translate(language, key, placeholders);
