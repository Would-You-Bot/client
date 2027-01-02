import { Schema } from "effect";

export const DiscordMessage = Schema.Struct({
  id: Schema.String,
  components: Schema.optionalKey(Schema.Unknown),
  embeds: Schema.Array(
    Schema.Struct({
      description: Schema.optionalKey(Schema.NullOr(Schema.String)),
      footer: Schema.optionalKey(Schema.NullOr(Schema.Struct({ text: Schema.String }))),
    }),
  ),
});
export type DiscordMessage = typeof DiscordMessage.Type;
