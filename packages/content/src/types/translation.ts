import type en from "../../data/languages/en_EN.json";

type Leaves<Node, Prefix extends string = ""> = {
  [Key in keyof Node & string]: Node[Key] extends string
    ? `${Prefix}${Key}`
    : Leaves<Node[Key], `${Prefix}${Key}.`>;
}[keyof Node & string];

export type TranslationKey = Leaves<typeof en>;

export type Placeholders = Readonly<Record<string, string | number>>;
