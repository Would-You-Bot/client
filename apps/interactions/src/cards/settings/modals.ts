import { textInput } from "../../utils/modal-fields.ts";
import { modal } from "../../utils/replies.ts";

export const cooldownModal = (customId: string, title: string, label: string) =>
  modal(customId, title, [{ label, component: textInput("input", { placeholder: "20" }) }]);
