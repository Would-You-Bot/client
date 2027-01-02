import type { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import type { Voter } from "../types/bot-list-vote.ts";
import { linkButton, row } from "../utils/components.ts";
import { webhookName } from "../utils/webhook-name.ts";

export const voteLog = (
  voter: Voter,
  voteUrl: string,
  emoji: string,
): RESTPostAPIWebhookWithTokenJSONBody => ({
  content: `${emoji} Voted for me on <${voteUrl}>`,
  username: webhookName(voter.name),
  ...(voter.avatarUrl === null ? {} : { avatar_url: voter.avatarUrl }),
  components: [row(linkButton("Vote", voteUrl, "💻"))],
  allowed_mentions: { parse: [] },
});
