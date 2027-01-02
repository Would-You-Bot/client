import { Effect } from "effect";
import { Discord } from "../services/discord.ts";
import type { ComponentContext, ComponentHandler, Reply } from "../types/handler.ts";
import { notice } from "../utils/components.ts";
import { canSendMessages } from "../utils/interactions.ts";
import { keepVotingButtons } from "../utils/old-messages.ts";
import { replaysDisabled } from "../utils/replay-button.ts";
import { replyNotice, update } from "../utils/replies.ts";

export const replayHandler = (
  id: string,
  next: (context: ComponentContext) => NonNullable<Reply["after"]>,
): ComponentHandler => ({
  id,
  access: "anyone",
  cooldown: true,
  run: (context) => {
    const { guild, interaction, t } = context;
    if (!canSendMessages(interaction)) {
      return Effect.succeed(
        replyNotice("You don't have permission to use this button in this channel!", "danger"),
      );
    }
    return Effect.succeed(
      update(
        keepVotingButtons(interaction.message),
        replaysDisabled(guild)
          ? Effect.flatMap(Discord, ({ followUp }) =>
              followUp(interaction, notice(t("Rather.replays.disabled"), "warning")),
            )
          : next(context),
      ),
    );
  },
});
