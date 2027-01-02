import type { WelcomeEmbed } from "@would-you/domain";

export type WelcomeEmbedText = Exclude<keyof WelcomeEmbed, "timestamp">;

export const WELCOME_EMBED_BUTTONS = [
  "Title",
  "Description",
  "Content",
  "AuthorName",
  "AuthorURL",
  "FooterText",
  "FooterURL",
  "Thumbnail",
  "Image",
] as const;
export type WelcomeEmbedButton = (typeof WELCOME_EMBED_BUTTONS)[number];

interface FieldRule {
  readonly name: string;
  readonly kind: "text" | "link" | "image";
  readonly maxLength: number;
}

export const WELCOME_EMBED_RULES = {
  title: { name: "title", kind: "text", maxLength: 100 },
  titleUrl: { name: "title URL", kind: "link", maxLength: 1000 },
  description: { name: "description", kind: "text", maxLength: 1000 },
  content: { name: "content", kind: "text", maxLength: 400 },
  authorName: { name: "author name", kind: "text", maxLength: 100 },
  authorUrl: { name: "author URL", kind: "image", maxLength: 1000 },
  footerText: { name: "footer text", kind: "text", maxLength: 100 },
  footerUrl: { name: "footer URL", kind: "image", maxLength: 1000 },
  thumbnail: { name: "thumbnail", kind: "image", maxLength: 1000 },
  image: { name: "image", kind: "image", maxLength: 1000 },
} as const satisfies Readonly<Record<Exclude<WelcomeEmbedText, "color">, FieldRule>>;
export type WelcomeEmbedField = keyof typeof WELCOME_EMBED_RULES;

export const WELCOME_BUTTON_FIELDS: Readonly<
  Record<WelcomeEmbedButton, readonly [WelcomeEmbedField, WelcomeEmbedField?]>
> = {
  Title: ["title", "titleUrl"],
  Description: ["description"],
  Content: ["content"],
  AuthorName: ["authorName"],
  AuthorURL: ["authorUrl"],
  FooterText: ["footerText"],
  FooterURL: ["footerUrl"],
  Thumbnail: ["thumbnail"],
  Image: ["image"],
};

export const CLEARABLE_FIELDS = [
  { id: "author", field: "authorName", label: "Settings.button.welcomeEmbedAuthorNameMenu", suffix: "" },
  { id: "authorURL", field: "authorUrl", label: "Settings.button.welcomeEmbedAuthorURLMenu", suffix: "" },
  { id: "title", field: "title", label: "Settings.button.welcomeEmbedTitleMenu", suffix: "" },
  { id: "titleURL", field: "titleUrl", label: "Settings.button.welcomeEmbedTitleMenu", suffix: " URL" },
  {
    id: "description",
    field: "description",
    label: "Settings.button.welcomeEmbedDescriptionMenu",
    suffix: "",
  },
  { id: "content", field: "content", label: "Settings.button.welcomeEmbedContentMenu", suffix: "" },
  { id: "thumbnail", field: "thumbnail", label: "Settings.button.welcomeEmbedThumbnailMenu", suffix: "" },
  { id: "image", field: "image", label: "Settings.button.welcomeEmbedImageMenu", suffix: "" },
  { id: "footer", field: "footerText", label: "Settings.button.welcomeEmbedFooterTextMenu", suffix: "" },
  { id: "footerURL", field: "footerUrl", label: "Settings.button.welcomeEmbedFooterURLMenu", suffix: "" },
  { id: "color", field: "color", label: "Settings.button.welcomeEmbedColorMenu", suffix: "" },
] as const satisfies ReadonlyArray<{
  id: string;
  field: WelcomeEmbedText;
  label: string;
  suffix: string;
}>;
