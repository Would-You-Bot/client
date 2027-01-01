// @ts-ignore
import { R2 } from "@rivo-gg/cloudflare-r2";
import { v4 as uuid } from "uuid";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { utilitySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

const button: Button = {
  name: "webhookAvatar",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction.guildId);

    if (!premium.result) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "Settings.premium"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const { data } = await new Modal({
      title: "Custom Avatar",
      customId: "webhookAvatarModal",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Provide a Discord attachment link",
          required: true,
          placeholder: "Please provide a valid format: PNG, JPG, GIF, WEBP",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value ?? "";
    const regex =
      /https?:\/\/(www.|i.|cdn.|media.)discordapp\.(com|net)\/attachments\/[^\s]+\/[^\s]+\/[^\s]+(.png|.jpg|.gif|.jpeg|.webp)/g;

    if (!regex.test(value)) {
      data?.modal.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "Settings.invalidLink"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const r2 = new R2({
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
      accessKeyId: process.env.CLOUDFLARE_ACCESS_KEY_ID!,
      secretAccessKey: process.env.CLOUDFLARE_SECRET_ACCESS_KEY!,
    });

    const bucket = r2.bucket("would-you");
    const image = await fetch(value)
      .then((response) => response.arrayBuffer())
      .then((buffer) => new Uint8Array(buffer));
    const upload = await bucket.upload(
      image,
      `${guildDb.guildID}-${uuid()}`,
      undefined,
      "image",
    );

    if (!upload.objectKey) {
      data?.modal.reply(
        v2(notice("An error occurred while uploading the image", "danger"), true),
      );
      return;
    }

    const webhookAvatar = `https://bucket.wouldyoubot.gg/${upload.objectKey}`;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      webhookAvatar,
    });

    await (data?.modal as any).update(
      v2(utilitySettingsCard(client, guildDb, { webhookAvatar })),
    );
  },
};

export default button;
