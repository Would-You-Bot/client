import type { Translator } from "@would-you/content";
import { GuildQuestions } from "@would-you/database";
import type { CustomQuestion } from "@would-you/domain";
import { Effect } from "effect";
import { addedQuestionPanel, customQuestionsPanel, removeAllPanel } from "../cards/custom-questions.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { notice, v2 } from "../utils/components.ts";
import { selectedValues } from "../utils/interactions.ts";
import { isPageAction, targetPage } from "../utils/paging.ts";
import { deferUpdate, update } from "../utils/replies.ts";

export const customQuestionsView = (
  t: Translator,
  questions: ReadonlyArray<CustomQuestion>,
  category: string | null,
  page: number,
) => {
  const panel = customQuestionsPanel(t, questions, category, page);
  return panel === null ? notice(t("wyCustom.error.empty")) : v2(panel, { ephemeral: true });
};

const answerSuggestion = (id: string, accepted: boolean): ComponentHandler => ({
  id,
  prefix: true,
  access: "settings",
  run: Effect.fn("components.answerSuggestion")(function* ({ guild, t }, argument) {
    const questions = yield* GuildQuestions;
    const pending = yield* questions.takeSuggestion(guild.guildId, argument);
    if (pending === null) return deferUpdate();
    if (accepted) yield* questions.reword(guild.guildId, pending.id, pending.suggestion);
    return update(
      v2(
        addedQuestionPanel(
          t,
          { id: pending.id, type: pending.type, question: accepted ? pending.suggestion : pending.original },
          accepted ? "reworded" : "kept",
        ),
      ),
    );
  }),
});

export const customQuestionComponents: ReadonlyArray<ComponentHandler> = [
  answerSuggestion("wycustom_add-", true),
  answerSuggestion("wycustom_remove-", false),
  {
    id: "wycustom_accept",
    access: "settings",
    run: Effect.fn("components.removeAllQuestions")(function* ({ guild, t }) {
      yield* (yield* GuildQuestions).removeAll(guild.guildId);
      return update(v2(removeAllPanel(t, "accept")));
    }),
  },
  {
    id: "wycustom_decline",
    access: "settings",
    run: ({ t }) => Effect.succeed(update(v2(removeAllPanel(t, "decline")))),
  },
  {
    id: "wycustom_view_select",
    access: "settings",
    run: Effect.fn("components.selectQuestionCategory")(function* ({ guild, interaction, t }) {
      const questions = yield* (yield* GuildQuestions).list(guild.guildId);
      return update(customQuestionsView(t, questions, selectedValues(interaction)[0] ?? null, 0));
    }),
  },
  {
    id: "wycustom_view_",
    prefix: true,
    access: "settings",
    run: Effect.fn("components.viewQuestions")(function* ({ guild, t }, argument) {
      const [action, category = null, page] = argument.split("_");
      if (!isPageAction(action)) return deferUpdate();
      const questions = yield* (yield* GuildQuestions).list(guild.guildId);
      return update(customQuestionsView(t, questions, category, targetPage(action, Number(page) || 0)));
    }),
  },
];
