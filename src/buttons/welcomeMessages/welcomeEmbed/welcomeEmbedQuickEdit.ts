import type { Button } from "../../../interfaces";
import { Colors, notice, v2 } from "../../../util/Components";
import { welcomeEmbed } from "../../../util/Models/zod/welcomeEmbed";
import { Modal, type ModalData } from "../../../util/modalHandler";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedFields,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

function defaultColor(value: unknown) {
  const hex = typeof value === "string" ? value.trim() : "";
  if (/^#[0-9a-f]{6}$/i.test(hex)) return Number.parseInt(hex.slice(1), 16);
  return Colors.brand;
}

const clearableFields: [string, string][] = [
  ["author", "Settings.button.welcomeEmbedAuthorNameMenu"],
  ["authorURL", "Settings.button.welcomeEmbedAuthorURLMenu"],
  ["title", "Settings.button.welcomeEmbedTitleMenu"],
  ["titleURL", "Settings.button.welcomeEmbedTitleMenu"],
  ["description", "Settings.button.welcomeEmbedDescriptionMenu"],
  ["content", "Settings.button.welcomeEmbedContentMenu"],
  ["thumbnail", "Settings.button.welcomeEmbedThumbnailMenu"],
  ["image", "Settings.button.welcomeEmbedImageMenu"],
  ["footer", "Settings.button.welcomeEmbedFooterTextMenu"],
  ["footerURL", "Settings.button.welcomeEmbedFooterURLMenu"],
];

const button: Button = {
  name: "welcomeEmbedQuickEdit",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const t = (key: string) =>
      client.translation.get(guildDb?.language, key);

    const { data } = await new Modal({
      title: t("Settings.components.welcomeEmbed.quickEditTitle"),
      customId: "welcomeEmbedQuickEdit",
      fields: [
        {
          customId: "color",
          type: "color",
          label: t("Settings.components.welcomeEmbed.colorLabel"),
          description: t("Settings.components.welcomeEmbed.colorDesc"),
          required: true,
          defaultColor: defaultColor(guildDb.welcomeEmbedColor),
        },
        {
          customId: "timestamp",
          type: "checkbox",
          label: t("Settings.components.welcomeEmbed.timestamp"),
          description: t("Settings.components.welcomeEmbed.timestampDesc"),
          default: Boolean(guildDb.welcomeEmbedTimestamp),
        },
        {
          customId: "enabled",
          type: "checkbox",
          label: t("Settings.components.welcomeEmbed.enable"),
          description: t("Settings.components.welcomeEmbed.enableDesc"),
          default: Boolean(guildDb.welcomeEmbed),
        },
        {
          customId: "clear",
          type: "checkboxGroup",
          label: t("Settings.components.welcomeEmbed.clearFields"),
          description: t("Settings.components.welcomeEmbed.clearFieldsDesc"),
          required: false,
          minValues: 0,
          maxValues: 10,
          options: clearableFields.map(([field, key]) => ({
            label:
              field === "titleURL"
                ? `${t(key)} URL`
                : t(key) || field,
            value: field,
          })),
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const values = data.values;
    const picked = values.color;
    const color =
      typeof picked === "number"
        ? `#${picked.toString(16).padStart(6, "0")}`
        : guildDb.welcomeEmbedColor || "#ffffff";
    const enabled = Boolean(values.enabled);

    const overrides: Record<string, any> = {
      welcomeEmbedColor: color,
      welcomeEmbedTimestamp: Boolean(values.timestamp),
      welcomeEmbed: enabled,
    };

    const clear = Array.isArray(values.clear) ? values.clear : [];
    for (const key of clear) {
      const property = welcomeEmbedFields[String(key)];
      if (property) overrides[property] = null;
    }

    const schema = welcomeEmbed({ guildDb, color });
    if (
      (guildDb.welcomeEmbed || enabled) &&
      schema.error &&
      schema.error.issues.length > 0
    ) {
      const errors = schema.error.issues
        .map((err) => `${err.path}: ${err.message}`)
        .join("\n");
      await (data.modal as any).reply(v2(notice(errors, "danger"), true));
      return;
    }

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
