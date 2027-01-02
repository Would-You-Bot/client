import type { MongoDocument } from "../types/mongo-document.ts";

export const isMissing = (value: unknown): boolean => value === undefined || value === null;

export const cleanText = (value: string): string => value.replaceAll("\u0000", "").toWellFormed();

export const textOrNull = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? cleanText(value) : null;

export const textOf = (value: unknown): string => textOrNull(value) ?? "";

export const booleanOf = (value: unknown, fallback = false): boolean =>
  typeof value === "boolean" ? value : fallback;

export const integerOf = (value: unknown, fallback: number): number => {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? Math.trunc(number) : fallback;
};

export const oneOf = <const A extends string>(value: unknown, allowed: ReadonlyArray<A>, fallback: A): A =>
  allowed.find((candidate) => candidate === value) ?? fallback;

export const listOf = (value: unknown): ReadonlyArray<unknown> => (Array.isArray(value) ? value : []);

export const documentOf = (value: unknown): MongoDocument =>
  typeof value === "object" && value !== null ? (value as MongoDocument) : {};

export const dateOrNull = (value: unknown): Date | null =>
  value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;

export const epochOrNull = (value: unknown, unit: "seconds" | "milliseconds"): Date | null => {
  const number = integerOf(value, 0);
  return number > 0 ? new Date(unit === "seconds" ? number * 1000 : number) : null;
};
