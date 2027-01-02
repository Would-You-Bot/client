import { Option, Schema } from "effect";
import { DscbotVote, LegacyTopggVote, TopggTest, TopggVote } from "../schemas/bot-list-votes.ts";
import type { BotListVote } from "../types/bot-list-vote.ts";

const fromJson = <S extends Schema.Decoder<unknown>>(
  schema: S,
  toVote: (value: S["Type"]) => BotListVote,
) => {
  const decode = Schema.decodeUnknownOption(Schema.fromJsonString(schema));
  return (body: string): BotListVote | null => Option.getOrNull(Option.map(decode(body), toVote));
};

const topggUrl = (botId: string) => `https://top.gg/bot/${botId}/vote`;

const ofSignedEvent = (
  { project, user }: (typeof TopggTest.Type | typeof TopggVote.Type)["data"],
  key: string | null,
): BotListVote => ({
  key,
  userId: user.platform_id,
  voter: { name: user.name, avatarUrl: user.avatar_url },
  voteUrl: topggUrl(project.platform_id),
});

const signedVote = fromJson(TopggVote, ({ data }) => ofSignedEvent(data, `topgg:${data.id}`));
const signedTest = fromJson(TopggTest, ({ data }) => ofSignedEvent(data, null));

export const parseSignedTopggVote = (body: string) => signedVote(body) ?? signedTest(body);

export const parseLegacyTopggVote = fromJson(LegacyTopggVote, ({ bot, type, user }) => ({
  key: type === "test" ? null : `topgg:${user}`,
  userId: user,
  voter: null,
  voteUrl: topggUrl(bot),
}));

export const parseDscbotVote = fromJson(DscbotVote, ({ listing_id, user_id }) => ({
  key: `dscbot:${user_id}`,
  userId: user_id,
  voter: null,
  voteUrl: `https://dsc.bot/${listing_id}/vote`,
}));
