import type { Question } from "@would-you/domain";
import { Effect } from "effect";
import { CHANNEL_CONCURRENCY, PAGE_MARGIN_MS, PROGRESS_EVERY } from "../constants/question-import.ts";
import { DiscordHistory } from "../services/discord-history.ts";
import { VotedMessages } from "../services/voted-messages.ts";
import type { FoundQuestion, VotedChannel, VotedMessage } from "../types/question-import.ts";
import { findQuestions, snowflakeAt, votesAfterPage } from "../utils/old-question-messages.ts";

const readChannel = Effect.fnUntraced(function* (
  { channelId, votes }: VotedChannel,
  questions: ReadonlyMap<string, Question>,
) {
  const history = yield* DiscordHistory;
  const found: Array<FoundQuestion> = [];
  let open: ReadonlyArray<VotedMessage> = votes;
  let status = 200;
  for (let next = open[0]; next !== undefined && status === 200; next = open[0]) {
    const page = yield* history.after(channelId, snowflakeAt(next.sentAt.getTime() - PAGE_MARGIN_MS));
    status = page.status;
    found.push(...findQuestions(page.messages, open, questions));
    open = votesAfterPage(page.messages, open);
  }
  return { channelId, status, found, missing: votes.length - found.length };
});

export const importQuestions = Effect.gen(function* () {
  const votedMessages = yield* VotedMessages;
  const questions = yield* votedMessages.questions;
  const channels = yield* votedMessages.channels;
  const totals = { channels: 0, found: 0, missing: 0 };
  const progress = () =>
    Effect.logInfo(
      `${totals.channels} of ${channels.length} channels, ${totals.found} messages found, ${totals.missing} gone`,
    );
  yield* progress();
  yield* Effect.forEach(
    channels,
    (channel) =>
      readChannel(channel, questions).pipe(
        Effect.tap((result) => votedMessages.save(result)),
        Effect.tap(({ found, missing }) => {
          totals.channels += 1;
          totals.found += found.length;
          totals.missing += missing;
          return totals.channels % PROGRESS_EVERY === 0 ? progress() : Effect.void;
        }),
        Effect.catchTag("DiscordUnavailable", ({ message }) =>
          Effect.logWarning(`A channel is left for the next run: ${message}`),
        ),
      ),
    { concurrency: CHANNEL_CONCURRENCY, discard: true },
  );
  yield* progress();
});
