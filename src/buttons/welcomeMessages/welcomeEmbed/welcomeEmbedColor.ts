import type { Button } from "../../../interfaces";
import { Colors, notice, v2 } from "../../../util/Components";
import { welcomeEmbed } from "../../../util/Models/zod/welcomeEmbed";
import { Modal, type ModalData } from "../../../util/modalHandler";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

function defaultColor(value: unknown) {
  const hex = typeof value === "string" ? value.trim() : "";
  if (/^#[0-9a-f]{6}$/i.test(hex)) return Number.parseInt(hex.slice(1), 16);
  return Colors.brand;
}

const button: Button = {
  name: "welcomeEmbedColor",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const t = (key: string) =>
      client.translation.get(guildDb?.language, key);

    const { data } = await new Modal({
      title: t("Settings.components.welcomeEmbed.colorTitle"),
      customId: `WelcomeEmbedEdit-${Math.floor(Math.random() * 1000000) + 1}`,
      fields: [
        {
          customId: "color",
          type: "color",
          label: t("Settings.components.welcomeEmbed.colorLabel"),
          description: t("Settings.components.welcomeEmbed.colorDesc"),
          required: true,
          defaultColor: defaultColor(guildDb.welcomeEmbedColor),
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;
    const picked = data.values.color;
    const value =
      typeof picked === "number"
        ? `#${picked.toString(16).padStart(6, "0")}`
        : guildDb.welcomeEmbedColor || "#ffffff";

    const schema = welcomeEmbed({ guildDb, color: value });
    if (
      guildDb.welcomeEmbed &&
      schema.error &&
      schema.error.issues.length > 0
    ) {
      const errors = schema.error.issues
        .map((err) => `${err.path}: ${err.message}`)
        .join("\n");
      await (data.modal as any).reply(v2(notice(errors, "danger"), true));
      return;
    }

    const overrides = { welcomeEmbedColor: value };
    await (data.modal as any).deferUpdate();
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      ...overrides,
    });

    await (data.modal as any).editReply(
      welcomeEmbedPayload(client, guildDb, overrides),
    );
    await syncWelcomeEmbedPreview(client, data.modal, guildDb, overrides);
  },
};

export default button;
