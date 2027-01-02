import { Schema } from "effect";

const TopggVoter = Schema.Struct({
  platform_id: Schema.String,
  name: Schema.String,
  avatar_url: Schema.NullOr(Schema.String),
});

const TopggProject = Schema.Struct({ platform_id: Schema.String });

export const TopggVote = Schema.Struct({
  type: Schema.Literal("vote.create"),
  data: Schema.Struct({ id: Schema.String, user: TopggVoter, project: TopggProject }),
});

export const TopggTest = Schema.Struct({
  type: Schema.Literal("webhook.test"),
  data: Schema.Struct({ user: TopggVoter, project: TopggProject }),
});

export const LegacyTopggVote = Schema.Struct({
  bot: Schema.String,
  user: Schema.String,
  type: Schema.Literals(["upvote", "test"]),
});

export const DscbotVote = Schema.Struct({
  listing_id: Schema.String,
  user_id: Schema.String,
});
