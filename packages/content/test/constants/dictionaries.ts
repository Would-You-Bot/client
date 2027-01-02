import type { Language } from "@would-you/domain";
import de from "../../data/languages/de_DE.json" with { type: "json" };
import en from "../../data/languages/en_EN.json" with { type: "json" };
import es from "../../data/languages/es_ES.json" with { type: "json" };
import fr from "../../data/languages/fr_FR.json" with { type: "json" };
import it from "../../data/languages/it_IT.json" with { type: "json" };

export const DICTIONARIES: Readonly<Record<Language, object>> = {
  en_EN: en,
  de_DE: de,
  es_ES: es,
  fr_FR: fr,
  it_IT: it,
};
