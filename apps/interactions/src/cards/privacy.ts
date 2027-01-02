import type { Translator } from "@would-you/content";
import { ButtonStyle } from "discord-api-types/v10";
import { button, panel, row } from "../utils/components.ts";

export const privacyPanel = (t: Translator, enabled: boolean) =>
  panel({
    title: t("Privacy.settings"),
    description: `${t("Privacy.desc")}\n\n${t("Privacy.status")} ${t(enabled ? "Privacy.on" : "Privacy.off")}`,
    footer: t("Settings.embed.footer"),
    rows: [
      row(
        enabled
          ? button("privacy", t("Privacy.turnOff"), ButtonStyle.Danger)
          : button("privacy", t("Privacy.turnOn"), ButtonStyle.Success),
      ),
    ],
  });
