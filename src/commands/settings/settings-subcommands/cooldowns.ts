import type { ChatInputCommandInteraction } from "discord.js";
import type { IGuildModel } from "../../../util/Models/guildModel";
import type WouldYou from "../../../util/wouldYou";
import { v2 } from "../../../util/Components";
import { replaySettingsCard } from "../../../util/Defaults/Components/SettingsCards";

export default async function settingsGeneral(
  interaction: ChatInputCommandInteraction,
  client: WouldYou,
  guildDb: IGuildModel,
) {
  const card = replaySettingsCard(client, guildDb, {
    titleKey: "Settings.embed.cooldownsTitle",
  });

  await interaction.reply(v2(card, true));
}
