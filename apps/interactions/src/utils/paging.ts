export const PAGE_ACTIONS = ["first", "previous", "next", "last"] as const;
export type PageAction = (typeof PAGE_ACTIONS)[number];

export const PAGE_EMOJIS: Readonly<Record<PageAction, string>> = {
  first: "⏪",
  previous: "◀️",
  next: "▶️",
  last: "⏩",
};

export const isPageAction = (value: string | undefined): value is PageAction =>
  PAGE_ACTIONS.some((action) => action === value);

export const targetPage = (action: PageAction, current: number): number =>
  action === "first"
    ? 0
    : action === "last"
      ? Number.MAX_SAFE_INTEGER
      : action === "previous"
        ? current - 1
        : current + 1;

export const clampPage = (page: number, pageCount: number): number =>
  Math.min(Math.max(Math.trunc(page) || 0, 0), Math.max(pageCount, 1) - 1);

export const isAtEdge = (action: PageAction, page: number, pageCount: number): boolean =>
  action === "first" || action === "previous" ? page <= 0 : page >= pageCount - 1;
