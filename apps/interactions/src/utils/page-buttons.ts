import { type APIButtonComponent, ButtonStyle } from "discord-api-types/v10";
import { button } from "./components.ts";
import { isAtEdge, PAGE_ACTIONS, PAGE_EMOJIS, type PageAction } from "./paging.ts";

interface PageButtons {
  readonly page: number;
  readonly pageCount: number;
  readonly customId: (action: PageAction) => string;
  readonly label: (action: PageAction) => string;
}

export const pageButtons = ({
  customId,
  label,
  page,
  pageCount,
}: PageButtons): ReadonlyArray<APIButtonComponent> =>
  PAGE_ACTIONS.map((action) =>
    button(customId(action), label(action), ButtonStyle.Secondary, {
      emoji: PAGE_EMOJIS[action],
      disabled: isAtEdge(action, page, pageCount),
    }),
  );
