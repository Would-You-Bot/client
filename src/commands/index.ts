import { captureException } from "@sentry/node";
import type {
  CacheType,
  ChatInputCommandInteraction,
  Interaction,
} from "discord.js";
import type { Event } from "../interfaces";
import { Colors, notice, panel, v2 } from "../util/Components";
import { reportError } from "../util/errorHandler";
import type { IGuildModel } from "../util/Models/guildModel";
import { UserModel } from "../util/Models/userModel";
import type WouldYou from "../util/wouldYou";

const statsMap: Record<string, string> = {
  wouldyourather: "wouldyourather.used.command",
  neverhaveiever: "neverhaveiever.used.command",
  higherlower: "higherlower.used.command",
  wwyd: "whatwouldyoudo.used.command",
  truth: "truth.used.command",
  dare: "dare.used.command",
  random: "random.used.command",
  topic: "topic.used.command",
};

const allowedInDMs = new Set([
  "dare",
  "truth",
  "random",
  "wouldyourather",
  "neverhaveiever",
  "higherlower",
  "whatwouldyoudo",
  "topic",
  "leaderboard",
  "privacy",
  "language",
]);

const commandInteractionEvent: Event = {
  event: "interactionCreate",
  execute: async (client: WouldYou, interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    let guildDb: IGuildModel | null = null;

    try {
      console.log(
        `[INFO] INTERACTION ${interaction.id} RUN BY (${interaction.user.id}, ${interaction.user.username}) COMMAND ${interaction.commandName}`,
      );

      if (interaction.guildId !== null) {
        guildDb = await client.database.getGuild(interaction.guildId, true);
        client.database
          .updateGuild(interaction.guildId, {
            lastUsageTimestamp: Date.now(),
          })
          .catch((err) => captureException(err));
      }

      let cooldownKey: string | undefined;
      let cooldown = 0;

      if (
        guildDb != null &&
        command.cooldown &&
        guildDb.commandCooldown !== 0
      ) {
        cooldown = Number(guildDb.commandCooldown ?? 0);

        if (guildDb.commandBy === "Guild") {
          cooldownKey =
            guildDb.commandType === "Command"
              ? `${interaction.guild?.id}-${interaction.commandName}`
              : `${interaction.guild?.id}`;
        } else if (guildDb.commandBy === "User") {
          cooldownKey =
            guildDb.commandType === "Command"
              ? `${interaction.user.id}-${interaction.commandName}`
              : interaction.user.id;
        }

        if (cooldownKey && cooldown) {
          if (
            client.used.has(cooldownKey) &&
            client.used.get(cooldownKey)! > Date.now()
          ) {
            await interaction.reply(
              v2(
                notice(
                  `${guildDb.commandType === "Command" ? "You can use this command again" : "You can use commands again"} <t:${Math.floor(client.used.get(cooldownKey) / 1000)}:R>!`,
                  "warning",
                ),
                true,
              ),
            );
            return;
          }
          client.used.set(cooldownKey, Date.now() + cooldown);
          setTimeout(() => client.used.delete(cooldownKey!), cooldown);
        }
      }

      const fieldPath = statsMap[interaction.commandName];
      const userUpdate: Record<string, any> = {
        $setOnInsert: { userID: interaction.user.id },
      };
      if (fieldPath) userUpdate.$inc = { [fieldPath]: 1 };
      UserModel.updateOne(
        { userID: interaction.user.id },
        userUpdate,
        { upsert: true, setDefaultsOnInsert: true },
      ).catch((err) => captureException(err));

      if (!interaction.guild && !allowedInDMs.has(interaction.commandName)) {
        await interaction.reply(
          v2(
            notice(
              "This command is only usable on a Discord Server!\nYou want to test Would You? Join the support server!\nhttps://discord.gg/vMyXAxEznS",
              "warning",
            ),
            true,
          ),
        );
        return;
      }

      await command.execute(
        interaction as ChatInputCommandInteraction<CacheType>,
        client,
        guildDb as IGuildModel,
      );

      if (guildDb && guildDb.dmsError) {
        const repliedMessage = await interaction.fetchReply();
        const card = panel({
          title: "Daily Message Error",
          description: `Hello, sorry to bother you, but Would You encountered an error in its Daily Message system.\n\nThe error is as follows:\n${guildDb.dmsError}\n\nIf you aren't an administrator for this server, please contact them and send them this message for them to fix.\n**Support Server**: https://discord.gg/vMyXAxEznS`,
          color: Colors.warning,
          footer: "Would You",
        });
        await repliedMessage
          .reply(v2(card))
          .catch((err) => captureException(err));
        client.database
          .updateGuild(guildDb.guildID, { dmsError: null })
          .catch((err) => captureException(err));
      }
    } catch (err) {
      await reportError(client, interaction, err, {
        language: guildDb?.language,
        context: `command ${interaction.commandName}`,
      });
    }
  },
};

export default commandInteractionEvent;
