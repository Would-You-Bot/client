import type { Guild, QuestionPlace } from "@would-you/domain";
import { type APIInteraction, InteractionContextType } from "discord-api-types/v10";

export const questionPlace = (guild: Guild | null, interaction: APIInteraction): QuestionPlace => {
  if (guild !== null) return "server";
  if (interaction.guild_id !== undefined) return "personal";
  return interaction.context === InteractionContextType.PrivateChannel ? "group" : "dm";
};
