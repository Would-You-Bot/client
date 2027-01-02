import { Predicate } from "effect";

export const flatten = (dictionary: object, prefix = ""): ReadonlyMap<string, string> =>
  new Map(
    Object.entries(dictionary).flatMap(([key, value]) =>
      Predicate.isString(value)
        ? [[`${prefix}${key}`, value] as const]
        : [...flatten(value, `${prefix}${key}.`)],
    ),
  );

export const placeholders = (text = ""): Array<string> => (text.match(/{\w+}|<[:/][^>]+>/g) ?? []).toSorted();
