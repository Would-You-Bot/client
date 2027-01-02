import { DEFAULT_LANGUAGE, type Language } from "@would-you/domain";
import type { APIInteraction } from "discord-api-types/v10";

const LANGUAGE_BY_LOCALE: Readonly<Record<string, Language>> = {
  de: "de_DE",
  es: "es_ES",
  fr: "fr_FR",
  it: "it_IT",
};

export const languageOf = (interaction: APIInteraction): Language =>
  "locale" in interaction
    ? (LANGUAGE_BY_LOCALE[interaction.locale.slice(0, 2)] ?? DEFAULT_LANGUAGE)
    : DEFAULT_LANGUAGE;
