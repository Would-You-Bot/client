import { Effect } from "effect";
import { commandListPanel, helpPanel } from "../cards/help.ts";
import { Discord } from "../services/discord.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { v2 } from "../utils/components.ts";
import { update } from "../utils/replies.ts";

export const helpButtons: ReadonlyArray<ComponentHandler> = [
  {
    id: "viewCommands",
    access: "anyone",
    run: Effect.fn("components.viewCommands")(function* ({ language, t }) {
      return update(v2(commandListPanel(t, language, yield* (yield* Discord).commands)));
    }),
  },
  {
    id: "viewHelp",
    access: "anyone",
    run: Effect.fn("components.viewHelp")(function* ({ t }) {
      return update(v2(helpPanel(t, yield* (yield* Discord).commands)));
    }),
  },
];
