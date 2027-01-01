import { captureException } from "@sentry/node";
import axios from "axios";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  type PermissionsBitField,
  SlashCommandBuilder,
  MessageFlags,
  FileBuilder,
} from "discord.js";
import "dotenv/config";
import { v4 as uuidv4 } from "uuid";
import type { ChatInputCommand } from "../../interfaces";
import { Colors, notice, panel, v2 } from "../../util/Components";
import { permissionErrorCard } from "../../util/Defaults/Components/SettingsCards";
import { reportError } from "../../util/errorHandler";
import {
  generateNHIE,
  generateWWYD,
  generateWYR,
} from "../../util/generateText";
import { customViewCard } from "../../util/Functions/customView";

function linkRow(label: string, url: string) {
  return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel(label)
      .setStyle(ButtonStyle.Link)
      .setURL(url),
  );
}

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("custom")
    .setDescription("Lets you manage your own questions")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Fügt eigene WouldYou Fragen hinzu",
      "es-ES": "Añade mensajes Would You personalizados",
      fr: "Ajoute des messages personnalisés au bot",
      it: "Aggiungi messaggi personalizzati a Would You",
    })
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Adds a custom message")
        .addStringOption((option) =>
          option
            .setName("options")
            .setDescription(
              "Select which category you want this custom message to be in.",
            )
            .setRequired(true)
            .addChoices(
              { name: "Would You Rather", value: "wouldyourather" },
              { name: "Never Have I Ever", value: "neverhaveiever" },
              { name: "What Would You Do", value: "wwyd" },
              { name: "Truth", value: "truth" },
              { name: "Dare", value: "dare" },
              { name: "Topic", value: "topic" },
            ),
        )
        .addStringOption((option) =>
          option
            .setName("message")
            .setDescription(
              "Input a message to create a custom WouldYou message.",
            )
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Removes a custom message.")
        .addStringOption((option) =>
          option
            .setName("message")
            .setDescription("Input a custom WouldYou ID number to remove it.")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("removeall")
        .setDescription("Removes all custom messages."),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("view")
        .setDescription("Views all of your custom WouldYou messages")
        .addStringOption((option) =>
          option
            .setName("category")
            .setDescription("Only show messages in this category")
            .setRequired(false)
            .addChoices(
              { name: "Would You Rather", value: "wouldyourather" },
              { name: "Never Have I Ever", value: "neverhaveiever" },
              { name: "What Would You Do", value: "wwyd" },
              { name: "Truth", value: "truth" },
              { name: "Dare", value: "dare" },
              { name: "Topic", value: "topic" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("import")
        .setDescription("Imports custom messages from a JSON file.")
        .addAttachmentOption((option) =>
          option
            .setName("attachment")
            .setDescription(
              "Import a JSON file containing useless or useful Would You custom messages.",
            )
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("export")
        .setDescription("Exports custom messages into a JSON file."),
    ),

  execute: async (interaction, client, guildDb) => {
    const t = (key: string, data?: Record<string, any>) =>
      client.translation.get(guildDb?.language, key, data);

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

    switch (interaction.options.getSubcommand()) {
      case "add": {
        const option =
          interaction?.options?.getString("options")?.toLowerCase() || "";
        const premium = await client.premium.check(interaction.guildId);
        const message = interaction.options.getString("message") || "";

        if (
          !premium.result &&
          guildDb.customMessages.filter((e) => e.type === option).length + 1 >
            100
        ) {
          const card = panel({
            description: `:x: ${t("wyCustom.error.limit", {
              type: `\`${option}\``,
            })}`,
            color: Colors.danger,
            rows: [linkRow("Premium", "https://wouldyoubot.gg/premium")],
          });
          await interaction.reply(v2(card, true));
          return;
        }

        const newID = uuidv4();
        let generativeText: any;
        if (option === "wouldyourather")
          generativeText = generateWYR(client, message, newID, guildDb);
        else if (option === "neverhaveiever")
          generativeText = generateNHIE(client, message, newID, guildDb);
        else if (option === "wwyd")
          generativeText = generateWWYD(client, message, newID, guildDb);
        else generativeText = { value: true, type: option };

        const typeLabel =
          generativeText?.type === "wouldyourather"
            ? t("wyCustom.success.embedAdd.descWYR")
            : generativeText?.type === "wwyd"
              ? t("wyCustom.success.embedAdd.descWWYD")
              : t("wyCustom.success.embedAdd.descNHIE");

        const description = `${
          generativeText.value
            ? ""
            : `${t("wyCustom.success.embedAdd.descAccept", { type: typeLabel })}\n\n`
        }**${t("wyCustom.success.embedAdd.descID")}**: ${newID}\n**${t(
          "wyCustom.success.embedAdd.descCat",
        )}**: ${option}\n\n**${t("wyCustom.success.embedAdd.descCont")}**: \`${message}\``;

        const footer = `Would You ${
          generativeText.value
            ? ""
            : `| ${t("wyCustom.success.embedAdd.footerDisable")}`
        }`;

        const addRow = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
          new ButtonBuilder()
            .setLabel("Add")
            .setStyle(ButtonStyle.Primary)
            .setCustomId(`wycustom_add-${newID}`),
          new ButtonBuilder()
            .setLabel("Don't Add")
            .setStyle(ButtonStyle.Secondary)
            .setCustomId(`wycustom_remove-${newID}`),
        );

        const disabledRow = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
          new ButtonBuilder()
            .setLabel("Add")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(true)
            .setCustomId("wycustom_add"),
          new ButtonBuilder()
            .setLabel("Don't Add")
            .setDisabled(true)
            .setStyle(ButtonStyle.Secondary)
            .setCustomId("wycustom_remove"),
        );

        const makeCard = (rows: any[] = []) =>
          panel({
            title: t("wyCustom.success.embedAdd.title"),
            description,
            color: Colors.brand,
            footer,
            rows,
          });

        guildDb.customMessages.push({
          id: newID,
          question: message,
          type: option,
        });

        await client.database.updateGuild(
          interaction.guildId || "",
          {
            ...guildDb,
            customMessages: guildDb.customMessages,
          },
          true,
        );

        await interaction.reply(
          v2(makeCard(generativeText.value ? [] : [addRow]), true),
        );
        setTimeout(() => {
          if (!generativeText.value && client.customAdd.has(newID)) {
            interaction
              .editReply(v2(makeCard([disabledRow])))
              .catch((err) =>
                reportError(client, interaction, err, {
                  language: guildDb?.language,
                  context: "custom add edit",
                }),
              );
            client.customAdd.delete(newID);
          }
        }, 30 * 1000);
        return;
      }
      case "remove": {
        const message = interaction.options.getString("message");
        if (!guildDb.customMessages.find((c) => c.id === message)) {
          await interaction.reply(
            v2(
              notice(
                `Custom message with ID: ${message} doesn't exist.`,
                "warning",
              ),
              true,
            ),
          );
          return;
        }

        const filtered = guildDb.customMessages.filter((c) => c.id !== message);
        await client.database.updateGuild(
          interaction.guildId || "",
          {
            ...guildDb,
            customMessages: filtered,
          },
          true,
        );
        await interaction.reply(
          v2(
            notice(`Sucessfully deleted question with id: ${message}`, "success"),
            true,
          ),
        );
        break;
      }
      case "removeall": {
        if (guildDb.customMessages.length === 0) {
          await interaction.reply(
            v2(
              notice(
                t("wyCustom.success.embedRemoveAll.none"),
                "info",
              ),
              true,
            ),
          );
          return;
        }

        const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
          new ButtonBuilder()
            .setLabel("Accept")
            .setStyle(ButtonStyle.Danger)
            .setCustomId("wycustom_accept"),
          new ButtonBuilder()
            .setLabel("Decline")
            .setStyle(ButtonStyle.Secondary)
            .setCustomId("wycustom_decline"),
        );

        const card = panel({
          title: t("wyCustom.success.embedRemoveAll.title"),
          color: Colors.brand,
          footer: "Would You",
          rows: [row],
        });

        await interaction.reply(v2(card, true));
        return;
      }
      case "view": {
        if (guildDb.customMessages.length === 0) {
          await interaction.reply(v2(notice(t("wyCustom.error.empty"), "info"), true));
          return;
        }

        const card = customViewCard(
          client,
          guildDb,
          interaction.options.getString("category"),
          0,
        );
        if (!card) {
          await interaction.reply(v2(notice(t("wyCustom.error.empty"), "info"), true));
          return;
        }

        await interaction.reply(v2(card, true));
        return;
      }
      case "import": {
        const attachment = interaction.options.get("attachment");

        if (!attachment) {
          await interaction.reply(
            v2(notice(t("wyCustom.error.import.att1"), "warning"), true),
          );
          return;
        }

        if (!attachment.attachment?.name.includes(".json")) {
          await interaction.reply(
            v2(notice(t("wyCustom.error.import.att2"), "warning"), true),
          );
          return;
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        axios
          .get(attachment.attachment.url, {
            headers: {
              "Content-Type": "application/json",
            },
          })
          .then(async (response) => {
            if (response.data.length === 0) {
              await interaction.editReply(
                v2(notice(t("wyCustom.error.import.att3"), "warning")),
              );
              return;
            }

            if (
              !response.data.wouldyourather &&
              !response.data.neverhaveiever &&
              !response.data.truth &&
              !response.data.dare &&
              !response.data.wwyd &&
              !response.data.topic
            ) {
              await interaction.editReply(
                v2(notice(t("wyCustom.error.import.att4"), "warning")),
              );
              return;
            }

            if (
              response.data.wouldyourather?.length === 0 ||
              response.data.neverhaveiever?.length === 0 ||
              response.data.truth?.length === 0 ||
              response.data.dare?.length === 0 ||
              response.data.wwyd?.length === 0 ||
              response.data.topic?.length === 0
            ) {
              await interaction.editReply(
                v2(notice(t("wyCustom.error.import.att4"), "warning")),
              );
              return;
            }

            const prem: boolean[] = [];
            if (!(await client.premium.check(interaction.guildId)).result) {
              prem.push(true);
            }

            const all: string[] = [];
            for (const key in response.data) {
              if (!Object.prototype.hasOwnProperty.call(response.data, key)) continue;
              if (
                prem.length > 0 &&
                guildDb.customMessages.filter((e) => e.type === key).length +
                  response.data[key].length >
                  100
              ) {
                all.push(key);
              }
            }

            if (all.length > 0) {
              const card = panel({
                description: `:x: ${t("wyCustom.error.limit", {
                  type: all.map((e) => `\`${e}\``).join(", "),
                })}\n\n${t("wyCustom.error.addToLimit")}`,
                color: Colors.danger,
                rows: [
                  linkRow("Premium", "https://wouldyoubot.gg/premium"),
                ],
              });
              await interaction.editReply(v2(card));
            }

            for (const key in response.data) {
              if (!Object.prototype.hasOwnProperty.call(response.data, key)) continue;
              for (const d of response.data[key]) {
                if (!d.question || d.question === "") {
                  await interaction.editReply(
                    v2(notice(t("wyCustom.error.import.att4"), "warning")),
                  );
                  return;
                }
              }
            }

            const types = [
              "wouldyourather",
              "neverhaveiever",
              "truth",
              "dare",
              "wwyd",
              "topic",
            ] as const;

            for (const type of types) {
              const items = response.data[type];
              if (!items) continue;

              let count = guildDb.customMessages.filter(
                (e) => e.type === type,
              ).length;

              for (const d of items) {
                if (prem.length > 0 && count === 100) break;
                count++;
                guildDb.customMessages.push({
                  id: d.id ? d.id : uuidv4(),
                  question: d.question,
                  type,
                });
              }
            }

            await client.database.updateGuild(
              interaction.guildId || "",
              {
                ...guildDb,
                customMessages: guildDb.customMessages,
              },
              true,
            );

            if (all.length > 0) return;
            await interaction.editReply(
              v2(notice(t("wyCustom.success.import"), "success")),
            );
          })
          .catch(async (err) => {
            captureException(err);
            await interaction.editReply(
              v2(
                notice(
                  `${t("wyCustom.error.import.att15")}\n\nError: ${err}`,
                  "danger",
                ),
              ),
            );
          });
        break;
      }
      case "export": {
        if (guildDb.customMessages.length === 0) {
          await interaction.reply(
            v2(notice(t("wyCustom.error.export.none"), "warning"), true),
          );
          return;
        }

        await interaction.deferReply();

        const exportData: Record<string, { question: string; id: string }[]> =
          {};
        const types = [
          "wouldyourather",
          "neverhaveiever",
          "truth",
          "dare",
          "wwyd",
          "topic",
        ] as const;

        for (const type of types) {
          const messages = guildDb.customMessages
            .filter((c) => c.type === type)
            .map((c) => ({
              question: c.question,
              id: c.id,
            }));
          if (messages.length > 0) exportData[type] = messages;
        }

        const json = JSON.stringify(exportData, null, 2);
        const filename = `Custom_Messages_${interaction.guild?.id}.json`;
        const buildContent = (value: string) => {
          const fence = value.includes("```") ? "````" : "```";
          return `${t("wyCustom.success.export")}\n\n${fence}json\n${value}\n${fence}`;
        };

        let content = buildContent(json);
        if (content.length > 4000) {
          content = buildContent(JSON.stringify(exportData));
        }

        if (content.length <= 4000) {
          await interaction.editReply(v2(notice(content, "success")));
          break;
        }

        await interaction.editReply({
          ...v2(
            notice(t("wyCustom.success.export"), "success", {
              children: [
                new FileBuilder().setURL(`attachment://${filename}`),
              ],
            }),
          ),
          files: [
            {
              attachment: Buffer.from(json, "utf-8"),
              name: filename,
            },
          ],
        });
        break;
      }
    }
  },
};

export default command;
