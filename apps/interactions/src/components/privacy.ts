import { Users } from "@would-you/database";
import { Effect } from "effect";
import { privacyPanel } from "../cards/privacy.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { v2 } from "../utils/components.ts";
import { update } from "../utils/replies.ts";

export const privacyButton: ComponentHandler = {
  id: "privacy",
  access: "anyone",
  run: Effect.fn("components.privacy")(function* ({ t, user }) {
    return update(v2(privacyPanel(t, yield* (yield* Users).toggleVotePrivacy(user.id))));
  }),
};
