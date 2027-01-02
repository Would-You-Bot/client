import type { Translator } from "@would-you/content";
import { COLORS } from "../constants/colors.ts";
import { SUPPORT_URL } from "../constants/links.ts";
import type { MessageBody } from "../types/message.ts";
import { panel, v2 } from "../utils/components.ts";

export const errorNotice = (t: Translator, interactionId: string): MessageBody =>
  v2(
    panel({
      title: t("Error.title"),
      description: `${t("Error.description")}\n\n-# ID: \`${interactionId}\``,
      color: COLORS.danger,
      footer: t("Error.footer"),
    }),
    { ephemeral: true },
  );

export const dailyProblemNotice = (problem: string): MessageBody =>
  v2(
    panel({
      title: "Daily Message Error",
      description: [
        "Hello, sorry to bother you, but Would You encountered an error in its Daily Message system.",
        `The error is as follows:\n${problem}`,
        `If you aren't an administrator for this server, please contact them and send them this message for them to fix.\n**Support Server**: ${SUPPORT_URL}`,
      ].join("\n\n"),
      color: COLORS.warning,
      footer: "Would You",
    }),
  );
