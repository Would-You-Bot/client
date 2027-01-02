import type { Translator } from "@would-you/content";
import { MAX_STATEMENT_LENGTH, STATEMENT_FIELDS, TWO_TRUTHS_ID } from "../constants/two-truths.ts";
import { textInput } from "../utils/modal-fields.ts";
import { modal } from "../utils/replies.ts";

export const twoTruthsForm = (t: Translator) =>
  modal(TWO_TRUTHS_ID, t("TwoTruths.title"), [
    {
      label: t("TwoTruths.form.first"),
      description: t("TwoTruths.form.firstHint"),
      component: textInput(STATEMENT_FIELDS.first, {
        maxLength: MAX_STATEMENT_LENGTH,
        placeholder: t("TwoTruths.form.firstExample"),
      }),
    },
    {
      label: t("TwoTruths.form.second"),
      component: textInput(STATEMENT_FIELDS.second, {
        maxLength: MAX_STATEMENT_LENGTH,
        placeholder: t("TwoTruths.form.secondExample"),
      }),
    },
    {
      label: t("TwoTruths.form.lie"),
      description: t("TwoTruths.form.lieHint"),
      component: textInput(STATEMENT_FIELDS.lie, {
        maxLength: MAX_STATEMENT_LENGTH,
        placeholder: t("TwoTruths.form.lieExample"),
      }),
    },
  ]);
