import { Effect } from "effect";
import { guidePanel } from "../cards/guide.ts";
import { GUIDE_PAGES } from "../constants/guide.ts";
import { Discord } from "../services/discord.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { v2 } from "../utils/components.ts";
import { deferUpdate, update } from "../utils/replies.ts";

const pageHandler = (id: string): ComponentHandler => ({
  id,
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.guide")(function* ({ t }, name) {
    const page = GUIDE_PAGES.find((candidate) => candidate === name);
    return page === undefined
      ? deferUpdate()
      : update(v2(guidePanel(t, page, yield* (yield* Discord).commands)));
  }),
});

export const guidePages: ReadonlyArray<ComponentHandler> = [pageHandler("guide_"), pageHandler("guideMenu_")];
