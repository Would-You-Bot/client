import type { TranslationKey } from "@would-you/content";
import { TwoTruthsRounds } from "@would-you/database";
import { TWO_TRUTHS_OPEN_HOURS, TWO_TRUTHS_STATEMENTS, type TwoTruthsRound } from "@would-you/domain";
import { MessageFlags } from "discord-api-types/v10";
import { Clock, Effect, Option, Random, Schedule, Schema } from "effect";
import { OpenRoundCard, RevealedRoundCard } from "../cards/games/two-truths-card.ts";
import { twoTruthsForm } from "../cards/two-truths-form.ts";
import { GUESS_PREFIX, REVEAL_PREFIX, STATEMENT_FIELDS, TWO_TRUTHS_ID } from "../constants/two-truths.ts";
import { Discord } from "../services/discord.ts";
import type {
  AnyContext,
  ComponentContext,
  ComponentHandler,
  ModalContext,
  ModalHandler,
  Reply,
} from "../types/handler.ts";
import type { Statements } from "../types/two-truths.ts";
import { cardFormat } from "../utils/card-format.ts";
import { notice, relativeTime } from "../utils/components.ts";
import { canSendMessages, modalText } from "../utils/interactions.ts";
import { replaysDisabled } from "../utils/replay-button.ts";
import { reply, replyNotice, update } from "../utils/replies.ts";
import {
  canReveal,
  cleanStatement,
  escapeStatement,
  isOver,
  shownRound,
  statementProblem,
} from "../utils/two-truths.ts";

const HOUR_MS = 3_600_000;
const decodeNumber = Schema.decodeUnknownOption(Schema.Literals(TWO_TRUTHS_STATEMENTS));

const refusal = ({ guild, interaction }: AnyContext): TranslationKey | null => {
  if (guild !== null && !guild.twoTruthsEnabled) return "TwoTruths.error.disabled";
  return canSendMessages(interaction) ? null : "TwoTruths.error.permission";
};

export const openForm = (context: AnyContext): Reply => {
  const problem = refusal(context);
  return problem === null ? twoTruthsForm(context.t) : replyNotice(context.t(problem), "warning");
};

const gone = ({ t }: AnyContext) => replyNotice(t("TwoTruths.error.gone"), "warning");

const rememberMessage = Effect.fn("twoTruths.rememberMessage")(function* (
  { guild, interaction, t }: ModalContext,
  roundId: string,
) {
  const rounds = yield* TwoTruthsRounds;
  const { followUp, originalReply } = yield* Discord;
  const sent = yield* originalReply(interaction).pipe(
    Effect.retry({ times: 3, schedule: Schedule.exponential("200 millis") }),
  );
  if (((sent.flags ?? 0) & MessageFlags.Ephemeral) !== 0) {
    yield* rounds.remove(roundId);
    yield* followUp(interaction, notice(t("TwoTruths.error.hidden"), "warning"));
    return;
  }
  if (guild !== null) yield* rounds.locate(roundId, { channelId: sent.channel_id, messageId: sent.id });
});

const form: ModalHandler = {
  id: TWO_TRUTHS_ID,
  access: "anyone",
  run: Effect.fn("modals.twoTruths")(function* (context) {
    const { guild, interaction, language, t, user } = context;
    const refused = refusal(context);
    if (refused !== null) return replyNotice(t(refused), "warning");

    const field = (id: string) => cleanStatement(modalText(interaction, id));
    const lie = field(STATEMENT_FIELDS.lie);
    const written: Statements = [field(STATEMENT_FIELDS.first), field(STATEMENT_FIELDS.second), lie];
    const problem = statementProblem(written);
    if (problem !== null) {
      return replyNotice(
        [t(problem), ...written.map((statement) => `> ${escapeStatement(statement)}`)].join("\n"),
        "warning",
      );
    }

    const [first = "", second = "", third = ""] = yield* Random.shuffle(written);
    const round: TwoTruthsRound = {
      id: crypto.randomUUID(),
      authorId: user.id,
      language,
      lie: lie === first ? 1 : lie === second ? 2 : 3,
      revealsAt: new Date((yield* Clock.currentTimeMillis) + TWO_TRUTHS_OPEN_HOURS * HOUR_MS),
      revealedAt: null,
    };
    yield* (yield* TwoTruthsRounds).create(round);
    const statements: Statements = [escapeStatement(first), escapeStatement(second), escapeStatement(third)];
    return reply(
      new OpenRoundCard(round, { statements, author: user }, 0).toMessage({ format: cardFormat(guild) }),
      rememberMessage(context, round.id).pipe(
        Effect.catch((error) => Effect.logWarning("The message of a round could not be found", error)),
      ),
    );
  }),
};

const revealRound = Effect.fn("twoTruths.reveal")(function* (
  context: ComponentContext,
  round: TwoTruthsRound,
) {
  const { guild, interaction } = context;
  const shown = shownRound(interaction.message);
  if (shown === null) return gone(context);
  const rounds = yield* TwoTruthsRounds;
  const result = yield* rounds.reveal(round);
  return update(
    new RevealedRoundCard(round, shown, result, guild).toUpdateOf(interaction.message),
    rounds.forgetMessage(round.id),
  );
});

const guess: ComponentHandler = {
  id: GUESS_PREFIX,
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.twoTruths.guess")(function* (context, argument) {
    const { interaction, t, user } = context;
    const [roundId = "", choice] = argument.split("_");
    const number = decodeNumber(Number(choice));
    const rounds = yield* TwoTruthsRounds;
    const round = yield* rounds.find(roundId);
    const shown = shownRound(interaction.message);
    if (round === null || shown === null || Option.isNone(number)) return gone(context);
    if (isOver(round, yield* Clock.currentTimeMillis)) return yield* revealRound(context, round);
    if (round.authorId === user.id) return replyNotice(t("TwoTruths.error.author"), "warning");

    const guessCount = yield* rounds.guess(roundId, user.id, number.value);
    if (guessCount === null) return yield* revealRound(context, round);
    return update(
      new OpenRoundCard(round, shown, guessCount).toUpdateOf(interaction.message),
      Effect.flatMap(Discord, ({ followUp }) =>
        followUp(interaction, notice(t("TwoTruths.guessed", { number: number.value }), "success")),
      ),
    );
  }),
};

const reveal: ComponentHandler = {
  id: REVEAL_PREFIX,
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.twoTruths.reveal")(function* (context, roundId) {
    const { t, user } = context;
    const round = yield* (yield* TwoTruthsRounds).find(roundId);
    if (round === null) return gone(context);
    if (canReveal(round, user.id, yield* Clock.currentTimeMillis)) return yield* revealRound(context, round);
    return replyNotice(
      t("TwoTruths.error.onlyAuthor", {
        user: `<@${round.authorId}>`,
        time: relativeTime(round.revealsAt),
      }),
      "warning",
    );
  }),
};

const nextRound: ComponentHandler = {
  id: TWO_TRUTHS_ID,
  access: "anyone",
  cooldown: true,
  run: (context) =>
    Effect.succeed(
      replaysDisabled(context.guild)
        ? replyNotice(context.t("Rather.replays.disabled"), "warning")
        : openForm(context),
    ),
};

export const twoTruthsComponents: ReadonlyArray<ComponentHandler> = [guess, reveal, nextRound];
export const twoTruthsModals: ReadonlyArray<ModalHandler> = [form];
