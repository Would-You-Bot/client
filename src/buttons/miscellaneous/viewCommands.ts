import {
  ActionRowBuilder,
  ButtonBuilder,
  type MessageActionRowComponentBuilder,
  ButtonStyle,
} from "discord.js";
import type { Button } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";

const button: Button = {
  name: "viewCommands",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const languageMappings = {
      de_DE: "de",
      en_EN: "en",
      es_ES: "es",
      fr_FR: "fr",
      it_IT: "it",
    } as Record<string, string>;

    const commands = await client.application?.commands.fetch({
      withLocalizations: true,
    });
    const type = languageMappings[guildDb?.language] || "en";

    const description = (commands as any)
      .filter((e: any) => e.name !== "reload")
      .sort((a: any, b: any) => a.name.localeCompare(b.name))
      .map((n: any) => {
        const descriptionMap: { [key: string]: string | undefined } = {
          de: n.descriptionLocalizations?.de,
          es: n.descriptionLocalizations?.["es-ES"],
          fr: n.descriptionLocalizations?.fr,
          it: n.descriptionLocalizations?.it,
        };

        const commandDescription = descriptionMap[type] || n.description;
        return `</${n.name}:${n.id}> - ${commandDescription}`;
      })
      .join("\n");

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Would You Support")
        .setStyle(ButtonStyle.Link)
        .setEmoji("💫")
        .setURL("https://discord.gg/vMyXAxEznS"),
      new ButtonBuilder()
        .setLabel("Would You Invite")
        .setStyle(ButtonStyle.Link)
        .setEmoji("1009964111045607525")
        .setURL(
          "https://discord.com/oauth2/authorize?client_id=981649513427111957&permissions=275415247936&scope=bot%20applications.commands",
        ),
      new ButtonBuilder()
        .setLabel("View Help")
        .setCustomId("viewHelp")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("⬅️"),
    );

    const card = panel({
      title: "Would You - Commands",
      description,
      color: Colors.neutral,
      rows: [row],
    });

    await interaction.update(v2(card));
  },
};

export default button;
