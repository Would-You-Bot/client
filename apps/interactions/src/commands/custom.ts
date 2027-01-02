import { GuildQuestions } from "@would-you/database";
import { CUSTOM_QUESTIONS_PER_TYPE, QuestionType } from "@would-you/domain";
import { type APIAttachment, ComponentType } from "discord-api-types/v10";
import { Effect, Schema } from "effect";
import { HttpClient } from "effect/http";
import { addedQuestionPanel, limitPanel, removeAllPanel } from "../cards/custom-questions.ts";
import { customQuestionsView } from "../components/custom-questions.ts";
import { COLORS } from "../constants/colors.ts";
import { MAX_CUSTOM_QUESTION_LENGTH, QUESTION_TYPE_CHOICES } from "../constants/questions.ts";
import { Discord } from "../services/discord.ts";
import type { Command, CommandContext, WithGuild } from "../types/handler.ts";
import { choiceOption, commandData, fileOption, subcommand, textOption } from "../utils/command-data.ts";
import { notice, panel, v2 } from "../utils/components.ts";
import { attachmentOption, stringOption, subcommandOf } from "../utils/interactions.ts";
import { exportQuestions, planImport } from "../utils/question-import.ts";
import { deferReply, deferUpdate, reply, replyNotice } from "../utils/replies.ts";
import { suggestPrefix } from "../utils/suggest-prefix.ts";

type Context = WithGuild<CommandContext>;

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_INLINE_EXPORT = 3800;
const isQuestionType = Schema.is(QuestionType);

const add = Effect.fn("commands.custom.add")(function* ({ guild, interaction, premium, t }: Context) {
  const questions = yield* GuildQuestions;
  const type = stringOption(interaction, "options");
  const question = (stringOption(interaction, "message") ?? "").trim();
  if (!isQuestionType(type) || question === "") return deferUpdate();
  const { guildId } = guild;
  const counts = yield* questions.counts(guildId);
  if (!premium && (counts[type] ?? 0) >= CUSTOM_QUESTIONS_PER_TYPE) {
    return reply(v2(limitPanel(t, [type], false), { ephemeral: true }));
  }
  const id = crypto.randomUUID();
  const suggestion = suggestPrefix(type, guild.language, question);
  yield* questions.add([{ guildId, id, type, question }]);
  if (suggestion !== null) yield* questions.suggest({ id, guildId, type, original: question, suggestion });
  return reply(
    v2(addedQuestionPanel(t, { id, type, question }, suggestion === null ? "added" : "suggested"), {
      ephemeral: true,
    }),
  );
});

const remove = Effect.fn("commands.custom.remove")(function* ({ guild, interaction }: Context) {
  const id = (stringOption(interaction, "message") ?? "").trim();
  const removed = yield* (yield* GuildQuestions).remove(guild.guildId, id);
  return removed
    ? replyNotice(`Successfully deleted question with id: ${id}`, "success")
    : replyNotice(`Custom message with ID: ${id} doesn't exist.`, "warning");
});

const removeAll = Effect.fn("commands.custom.removeAll")(function* ({ guild, t }: Context) {
  const questions = yield* (yield* GuildQuestions).list(guild.guildId);
  return questions.length === 0
    ? replyNotice(t("wyCustom.success.embedRemoveAll.none"))
    : reply(v2(removeAllPanel(t, "title"), { ephemeral: true }));
});

const view = Effect.fn("commands.custom.view")(function* ({ guild, interaction, t }: Context) {
  const questions = yield* (yield* GuildQuestions).list(guild.guildId);
  return reply(customQuestionsView(t, questions, stringOption(interaction, "category"), 0));
});

const importFile = Effect.fn("commands.custom.importFile")(
  function* ({ guild, premium, t }: Context, attachment: APIAttachment) {
    const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
    const questions = yield* GuildQuestions;
    const content = yield* client.get(attachment.url).pipe(
      Effect.flatMap((response) => response.text),
      Effect.scoped,
      Effect.flatMap((text) =>
        Effect.try({ try: (): unknown => JSON.parse(text.replace(/^\uFEFF/, "")), catch: String }),
      ),
    );
    const plan = planImport(content, {
      guildId: guild.guildId,
      existing: yield* questions.list(guild.guildId),
      unlimited: premium,
    });
    if ("problem" in plan) return notice(t(plan.problem), "warning");
    yield* questions.add(plan.questions);
    return plan.limited.length > 0
      ? v2(limitPanel(t, plan.limited, true))
      : notice(t("wyCustom.success.import"), "success");
  },
  (effect, { t }) =>
    Effect.catch(effect, (error) =>
      Effect.logWarning("Custom questions could not be imported", error).pipe(
        Effect.as(notice(t("wyCustom.error.import.att15"), "danger")),
      ),
    ),
);

const importQuestions = (context: Context) => {
  const { interaction, t } = context;
  const attachment = attachmentOption(interaction, "attachment");
  if (attachment === null) return Effect.succeed(replyNotice(t("wyCustom.error.import.att1"), "warning"));
  if (!attachment.filename.toLowerCase().endsWith(".json") || attachment.size > MAX_IMPORT_BYTES) {
    return Effect.succeed(replyNotice(t("wyCustom.error.import.att2"), "warning"));
  }
  return Effect.succeed(
    deferReply(
      true,
      Effect.gen(function* () {
        const { editReply } = yield* Discord;
        yield* editReply(interaction, yield* importFile(context, attachment));
      }),
    ),
  );
};

const exportFile = Effect.fn("commands.custom.export")(function* ({ guild, interaction, t }: Context) {
  const questions = yield* (yield* GuildQuestions).list(guild.guildId);
  if (questions.length === 0) return replyNotice(t("wyCustom.error.export.none"), "warning");
  const json = JSON.stringify(exportQuestions(questions), null, 2);
  const message = t("wyCustom.success.export");
  if (json.length <= MAX_INLINE_EXPORT) {
    const fence = json.includes("```") ? "````" : "```";
    return reply(
      v2(panel({ description: `${message}\n\n${fence}json\n${json}\n${fence}`, color: COLORS.success })),
    );
  }
  const filename = `Custom_Messages_${guild.guildId}.json`;
  return deferReply(
    false,
    Effect.flatMap(Discord, ({ editReply }) =>
      editReply(interaction, {
        ...v2(
          panel({
            description: message,
            color: COLORS.success,
            children: [{ type: ComponentType.File, file: { url: `attachment://${filename}` } }],
          }),
        ),
        files: [{ name: filename, data: json, contentType: "application/json" }],
      }),
    ),
  );
});

const actions: Readonly<
  Record<string, (context: Context) => ReturnType<Extract<Command, { access: "settings" | "server" }>["run"]>>
> = {
  add,
  remove,
  removeall: removeAll,
  view,
  import: importQuestions,
  export: exportFile,
};

export const customCommand: Command = {
  access: "settings",
  data: commandData("custom", "Lets you manage your own questions", {
    localizations: {
      de: "Fügt eigene WouldYou Fragen hinzu",
      "es-ES": "Añade mensajes Would You personalizados",
      fr: "Ajoute des messages personnalisés au bot",
      it: "Aggiungi messaggi personalizzati a Would You",
    },
    options: [
      subcommand("add", "Adds a custom message", [
        choiceOption(
          "options",
          "Select which category you want this custom message to be in.",
          QUESTION_TYPE_CHOICES,
        ),
        textOption(
          "message",
          "Input a message to create a custom WouldYou message.",
          MAX_CUSTOM_QUESTION_LENGTH,
        ),
      ]),
      subcommand("remove", "Removes a custom message.", [
        textOption("message", "Input a custom WouldYou ID number to remove it."),
      ]),
      subcommand("removeall", "Removes all custom messages."),
      subcommand("view", "Views all of your custom WouldYou messages", [
        choiceOption("category", "Only show messages in this category", QUESTION_TYPE_CHOICES, false),
      ]),
      subcommand("import", "Imports custom messages from a JSON file.", [
        fileOption("attachment", "Import a JSON file containing Would You custom messages."),
      ]),
      subcommand("export", "Exports custom messages into a JSON file."),
    ],
  }),
  run: (context) =>
    actions[subcommandOf(context.interaction) ?? ""]?.(context) ?? Effect.succeed(deferUpdate()),
};
