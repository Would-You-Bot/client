import {
  PermissionFlagsBits,
  type PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";
import { stripe } from "../../util/stripeHandler";
import type { ChatInputCommand } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { permissionErrorCard } from "../../util/Defaults/Components/SettingsCards";

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("sync")
    .setDescription("Sync the current servers permium status")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Synchronisiere den aktuellen Permium-Status des Servers",
      "es-ES": "Sincronizar el estado actual de la prima de los servidores",
      fr: "Synchronise l'état de la prime des serveurs actuels",
      it: "Sincronizza lo stato attuale del permium dei server",
    }),
  execute: async (interaction, client, guildDb) => {
    const perms = interaction.member
      ?.permissions as Readonly<PermissionsBitField>;
    const hasManage = perms.has(PermissionFlagsBits.ManageGuild);
    const hasCustom =
      guildDb.customPerm &&
      (interaction?.member?.roles as Readonly<any>).cache.has(
        guildDb.customPerm,
      );

    if (guildDb.customPerm ? !(hasManage || hasCustom) : !hasManage) {
      await interaction.reply(v2(permissionErrorCard(client, guildDb), true));
      return;
    }

    const subscription = await stripe.subscriptions.search({
      query: `metadata['serverId']:'${interaction.guildId}'`,
    });

    const currentPeriodEnd =
      subscription?.data[0]?.items?.data[0]?.current_period_end;

    if (!currentPeriodEnd || currentPeriodEnd < ~~(Date.now() / 1000)) {
      return interaction.reply(
        v2(
          notice(
            "You currently don't have any active subscriptions to sync!",
            "warning",
          ),
          true,
        ),
      );
    }

    await client.database.updateGuild(interaction.guildId as string, {
      premiumUser: subscription?.data[0]?.metadata.userId,
      premium: 1,
      premiumExpiration: new Date(currentPeriodEnd * 1000),
    });

    await interaction.reply(
      v2(
        notice(
          "Successfully synced your premium subscription data!",
          "success",
        ),
        true,
      ),
    );
  },
};

export default command;
