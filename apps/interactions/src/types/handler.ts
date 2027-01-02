import type { BillingError, Subscriptions } from "@would-you/billing";
import type { Translator } from "@would-you/content";
import type { DatabaseError, Repositories } from "@would-you/database";
import type { Guild, Language } from "@would-you/domain";
import type {
  APIChatInputApplicationCommandInteraction,
  APIInteractionResponse,
  APIMessageComponentInteraction,
  APIModalSubmitInteraction,
  APIUser,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord-api-types/v10";
import type { Effect } from "effect";
import type { HttpClient } from "effect/http";
import type { AppConfig } from "../config/app-config.ts";
import type { DiscordError } from "../errors/discord-error.ts";
import type { ServiceError } from "../errors/service-error.ts";
import type { AvatarStorage } from "../services/avatar-storage.ts";
import type { Discord } from "../services/discord.ts";
import type { HigherLowerImages } from "../services/higher-lower-images.ts";
import type { Welcomes } from "../services/welcomes.ts";

export type HandlerServices =
  | AppConfig
  | AvatarStorage
  | Discord
  | HigherLowerImages
  | HttpClient.HttpClient
  | Repositories
  | Subscriptions
  | Welcomes;

export type HandlerError = BillingError | DatabaseError | DiscordError | ServiceError;

export interface HandlerContext<Interaction> {
  readonly interaction: Interaction;
  readonly user: APIUser;
  readonly guild: Guild | null;
  readonly language: Language;
  readonly premium: boolean;
  readonly t: Translator;
}

export type CommandContext = HandlerContext<APIChatInputApplicationCommandInteraction>;
export type ComponentContext = HandlerContext<APIMessageComponentInteraction>;
export type ModalContext = HandlerContext<APIModalSubmitInteraction>;
export type AnyContext = CommandContext | ComponentContext | ModalContext;

export type WithGuild<Context> = Context & { readonly guild: Guild };

export interface Reply {
  readonly response: APIInteractionResponse;
  readonly after?: Effect.Effect<unknown, HandlerError, HandlerServices>;
}

export type Handled = Effect.Effect<Reply, HandlerError, HandlerServices>;

interface OpenAccess<Context> {
  readonly access: "anyone";
  readonly run: (context: Context, argument: string) => Handled;
}

interface ServerAccess<Context> {
  readonly access: "server" | "settings";
  readonly run: (context: WithGuild<Context>, argument: string) => Handled;
}

export type Access<Context> = OpenAccess<Context> | ServerAccess<Context>;

export type Command = Access<CommandContext> & {
  readonly data: RESTPostAPIChatInputApplicationCommandsJSONBody;
  readonly cooldown?: boolean;
};

export type ComponentHandler = Access<ComponentContext> & {
  readonly id: string;
  readonly prefix?: boolean;
  readonly cooldown?: boolean;
};

export type ModalHandler = Access<ModalContext> & {
  readonly id: string;
  readonly prefix?: boolean;
};
