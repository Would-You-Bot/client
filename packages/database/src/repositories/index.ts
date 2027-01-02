import { Layer } from "effect";
import { ChannelWebhooks } from "./channel-webhooks.ts";
import { Cooldowns } from "./cooldowns.ts";
import { DailyRuns } from "./daily-runs.ts";
import { GatewayShards } from "./gateway-shards.ts";
import { GuildQuestions } from "./guild-questions.ts";
import { Guilds } from "./guilds.ts";
import { HigherLowerGames } from "./higher-lower-games.ts";
import { MemberVotes } from "./member-votes.ts";
import { QuestionMessages } from "./question-messages.ts";
import { Questions } from "./questions.ts";
import { TwoTruthsRounds } from "./two-truths-rounds.ts";
import { Users } from "./users.ts";
import { VoterPrivacy } from "./voter-privacy.ts";
import { Votes } from "./votes.ts";

export const RepositoriesLive = Layer.mergeAll(
  ChannelWebhooks.layer,
  Cooldowns.layer,
  DailyRuns.layer,
  GatewayShards.layer,
  GuildQuestions.layer,
  Guilds.layer,
  HigherLowerGames.layer,
  MemberVotes.layer,
  QuestionMessages.layer,
  Questions.layer,
  TwoTruthsRounds.layer,
  Users.layer,
  VoterPrivacy.layer,
  Votes.layer,
);

export type Repositories = Layer.Success<typeof RepositoriesLive>;
