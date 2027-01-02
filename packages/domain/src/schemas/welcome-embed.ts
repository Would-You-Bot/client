import { Schema } from "effect";

const text = Schema.NullOr(Schema.String);

export const WelcomeEmbed = Schema.Struct({
  title: text,
  titleUrl: text,
  description: text,
  authorName: text,
  authorUrl: text,
  thumbnail: text,
  image: text,
  footerText: text,
  footerUrl: text,
  color: text,
  timestamp: Schema.Boolean,
  content: text,
});
export type WelcomeEmbed = typeof WelcomeEmbed.Type;

export const EMPTY_WELCOME_EMBED: WelcomeEmbed = {
  title: null,
  titleUrl: null,
  description: null,
  authorName: null,
  authorUrl: null,
  thumbnail: null,
  image: null,
  footerText: null,
  footerUrl: null,
  color: null,
  timestamp: false,
  content: null,
};
