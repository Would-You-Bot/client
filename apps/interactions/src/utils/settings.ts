import { Guilds } from "@would-you/database";
import { type GuildPatch, MAX_COOLDOWN_SECONDS, MIN_COOLDOWN_SECONDS } from "@would-you/domain";
import type { APIInteraction } from "discord-api-types/v10";
import { Effect, Option, Schema } from "effect";
import { settingsPage } from "../cards/settings/index.ts";
import type { HandlerContext, WithGuild } from "../types/handler.ts";
import type { SettingsPage } from "../types/settings.ts";
import { v2 } from "./components.ts";
import { update } from "./replies.ts";

export type SettingsContext = WithGuild<HandlerContext<APIInteraction>>;

export const showPage = ({ guild, t }: SettingsContext, page: SettingsPage) =>
  settingsPage(t, guild, page).pipe(Effect.map((panel) => update(v2(panel))));

export const saveAndShow = Effect.fn("settings.saveAndShow")(function* (
  context: SettingsContext,
  page: SettingsPage,
  patch: GuildPatch,
) {
  const guild = yield* (yield* Guilds).update(context.guild.guildId, patch);
  return yield* showPage({ ...context, guild }, page);
});

const CooldownSeconds = Schema.FiniteFromString.check(
  Schema.isBetween({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }),
);
const decodeSeconds = Schema.decodeUnknownOption(CooldownSeconds);

export type CooldownProblem =
  "Settings.cooldownInvalid" | "Settings.replayCooldownMin" | "Settings.cooldownTooLong";

export const parseCooldown = (
  value: string,
): { readonly milliseconds: number } | { readonly problem: CooldownProblem } => {
  const seconds = value === "" ? Option.none() : decodeSeconds(value);
  if (Option.isNone(seconds)) return { problem: "Settings.cooldownInvalid" };
  if (seconds.value < MIN_COOLDOWN_SECONDS) return { problem: "Settings.replayCooldownMin" };
  if (seconds.value > MAX_COOLDOWN_SECONDS) return { problem: "Settings.cooldownTooLong" };
  return { milliseconds: Math.round(seconds.value * 1000) };
};

export const resolveTimezone = (value: string): string | null => {
  if (!value.includes("/")) return null;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
};
