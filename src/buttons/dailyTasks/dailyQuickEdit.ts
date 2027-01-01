import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import {
  Modal,
  type ModalData,
  type ModalFieldData,
} from "../../util/modalHandler";

const days = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const questionTypes = [
  { key: "wyr", value: "wyrModel" },
  { key: "wwyd", value: "wwydModel" },
  { key: "nhie", value: "nhieModel" },
  { key: "truth", value: "truthModel" },
  { key: "dare", value: "dareModel" },
  { key: "topics", value: "topicModel" },
];

const button: Button = {
  name: "dailyQuickEdit",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const t = (key: string) =>
      client.translation.get(guildDb?.language, key);
    const premium = await client.premium.check(interaction.guildId);

    const fields: ModalFieldData[] = [
      {
        customId: "dailyThread",
        type: "checkbox",
        label: t("Settings.components.dailyModal.thread"),
        description: t("Settings.components.dailyModal.threadDesc"),
        default: guildDb.dailyThread,
      },
      {
        customId: "dailyMsg",
        type: "checkbox",
        label: t("Settings.components.dailyModal.message"),
        description: t("Settings.components.dailyModal.messageDesc"),
        default: guildDb.dailyMsg,
      },
    ];

    if (premium.result) {
      fields.push({
        customId: "autoPin",
        type: "checkbox",
        label: t("Settings.components.dailyModal.autoPin"),
        description: t("Settings.components.dailyModal.autoPinDesc"),
        default: guildDb.autoPin,
      });
    }

    fields.push(
      {
        customId: "dailyQuestionType",
        type: "checkboxGroup",
        label: t("Settings.components.dailyModal.questionTypes"),
        description: t("Settings.components.dailyModal.questionTypesDesc"),
        required: true,
        minValues: 1,
        maxValues: 5,
        options: questionTypes.map((type) => ({
          label: t(`Settings.components.questionTypes.${type.key}`),
          value: type.value,
          default: guildDb.dailyQuestionType.includes(type.value),
        })),
      },
      {
        customId: "excludedDays",
        type: "checkboxGroup",
        label: t("Settings.components.dailyModal.excludedDays"),
        description: t("Settings.components.dailyModal.excludedDaysDesc"),
        required: false,
        minValues: 0,
        maxValues: 7,
        options: days.map((day, index) => ({
          label: client.translation.get(
            guildDb?.language,
            `Settings.select.${day}`,
          ),
          value: String(index),
          default: guildDb.excludedDays.includes(index),
        })),
      },
    );

    const { data } = await new Modal({
      title: t("Settings.components.dailyModal.title"),
      customId: "dailyQuickEdit",
      fields,
    } as ModalData).getData(interaction);

    if (!data) return;

    const values = data.values;
    const dailyQuestionType = Array.isArray(values.dailyQuestionType)
      ? [...values.dailyQuestionType]
      : guildDb.dailyQuestionType;
    const excludedDays = Array.isArray(values.excludedDays)
      ? values.excludedDays.map((day) => Number(day))
      : guildDb.excludedDays;

    const overrides = {
      dailyThread: Boolean(values.dailyThread),
      dailyMsg: Boolean(values.dailyMsg),
      ...(premium.result ? { autoPin: Boolean(values.autoPin) } : {}),
      dailyQuestionType,
      excludedDays,
    };

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      ...overrides,
    });

    await (data.modal as any).update(
      v2(dailySettingsCard(client, guildDb, overrides)),
    );
  },
};

export default button;
