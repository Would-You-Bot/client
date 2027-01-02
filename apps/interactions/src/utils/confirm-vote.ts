import type { APIMessageComponentInteraction } from "discord-api-types/v10";
import { Effect } from "effect";
import { Discord } from "../services/discord.ts";
import type { Reply } from "../types/handler.ts";
import type { MessageBody } from "../types/message.ts";
import { enableResults } from "./old-messages.ts";
import { reply, update } from "./replies.ts";

export const confirmVote = (
  interaction: APIMessageComponentInteraction,
  confirmation: MessageBody,
): Reply => {
  const enabled = enableResults(interaction.message);
  return enabled === null
    ? reply(confirmation)
    : update(
        enabled,
        Effect.flatMap(Discord, ({ followUp }) => followUp(interaction, confirmation)),
      );
};
