import {
  ActionRowBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const types = [
  { label: "Would You Rather", value: "wyrModel" },
  { label: "What Would You Do", value: "wwydModel" },
  { label: "Never Have I Ever", value: "nhieModel" },
  { label: "Truth", value: "truthModel" },
  { label: "Dare", value: "dareModel" },
  { label: "Topics", value: "topicModel" },
];

const button: Button = {
  name: "dailyQuestionType",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("selectMenuQuestionType")
          .setPlaceholder("Enable/Disable Question Types")
          .setMinValues(1)
          .setMaxValues(5)
          .addOptions(
            types.map((type) =>
              new StringSelectMenuOptionBuilder()
                .setLabel(type.label)
                .setDefault(guildDb.dailyQuestionType.includes(type.value))
                .setValue(type.value),
            ),
          ),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(
            guildDb?.language,
            "Settings.dailyQuestionType",
          ),
          [row],
        ),
      ),
    );
  },
};

export default button;
