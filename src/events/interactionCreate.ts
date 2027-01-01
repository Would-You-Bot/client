import type { ButtonInteraction, Interaction } from "discord.js";
import buttonInteractionEvent from "../buttons";
import commandInteractionEvent from "../commands";
import type { Event } from "../interfaces";
import { reportError } from "../util/errorHandler";
import type WouldYou from "../util/wouldYou";

const event: Event = {
  event: "interactionCreate",
  execute: async (
    client: WouldYou,
    interaction: Interaction | ButtonInteraction,
  ) => {
    try {
      if (interaction.isChatInputCommand()) {
        await commandInteractionEvent.execute(client, interaction);
      } else if (
        interaction.isButton() ||
        interaction.isAnySelectMenu() ||
        interaction.isMenuActionItem()
      ) {
        await buttonInteractionEvent.execute(client, interaction);
      }
    } catch (err) {
      await reportError(client, interaction, err, {
        context: `interaction ${interaction.id}`,
      });
    }
  },
};

export default event;
