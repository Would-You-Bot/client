interface Identified {
  readonly id: string;
  readonly prefix?: boolean;
}

export interface Match<Handler> {
  readonly handler: Handler;
  readonly argument: string;
}

export const createFinder = <Handler extends Identified>(handlers: ReadonlyArray<Handler>) => {
  const exact = new Map(handlers.filter(({ prefix }) => !prefix).map((handler) => [handler.id, handler]));
  const prefixed = handlers
    .filter(({ prefix }) => prefix)
    .toSorted((first, second) => second.id.length - first.id.length);

  return (customId: string): Match<Handler> | null => {
    const handler = exact.get(customId);
    if (handler !== undefined) return { handler, argument: "" };
    const match = prefixed.find(({ id }) => customId.startsWith(id));
    return match === undefined ? null : { handler: match, argument: customId.slice(match.id.length) };
  };
};
