import type {
  APIInteraction,
  APIInteractionResponse,
  APIMessage,
  APIMessageTopLevelComponent,
} from "discord-api-types/v10";
import { APPLICATION_ID } from "./services.ts";

interface Options {
  readonly guildId?: string | null;
  readonly userId?: string;
  readonly permissions?: string;
  readonly roles?: ReadonlyArray<string>;
}

const MANAGE_GUILD = String((1n << 5n) | (1n << 11n));
let sequence = 700000000000000000n;

const base = ({
  guildId = "200000000000000001",
  permissions = MANAGE_GUILD,
  roles = [],
  userId = "800000000000000001",
}: Options) => {
  sequence += 1n;
  const user = { id: userId, username: "player", discriminator: "0", global_name: "Player", avatar: null };
  return {
    id: String(sequence),
    token: `token-${sequence}`,
    application_id: APPLICATION_ID,
    version: 1,
    locale: "en-US",
    channel_id: "300000000000000001",
    channel: { id: "300000000000000001", type: 0 },
    entitlements: [],
    authorizing_integration_owners: guildId === null ? { "1": userId } : { "0": guildId },
    ...(guildId === null ? { user } : { guild_id: guildId, member: { user, permissions, roles } }),
  };
};

export const command = (name: string, options: Options = {}, values: ReadonlyArray<unknown> = []) =>
  ({
    ...base(options),
    type: 2,
    data: { id: "1", name, type: 1, options: values },
  }) as unknown as APIInteraction;

export const press = (
  customId: string,
  message: Partial<APIMessage> = {},
  options: Options & { readonly values?: ReadonlyArray<string> } = {},
) =>
  ({
    ...base(options),
    type: 3,
    data: {
      custom_id: customId,
      component_type: options.values === undefined ? 2 : 3,
      ...(options.values === undefined ? {} : { values: options.values }),
    },
    message: {
      id: "500000000000000001",
      channel_id: "300000000000000001",
      content: "",
      embeds: [],
      components: [],
      flags: 0,
      ...message,
    },
  }) as unknown as APIInteraction;

export const submit = (customId: string, fields: Readonly<Record<string, string>>, options: Options = {}) =>
  ({
    ...base(options),
    type: 5,
    data: {
      custom_id: customId,
      components: Object.entries(fields).map(([custom_id, value]) => ({
        type: 18,
        component: { type: 4, custom_id, value },
      })),
    },
  }) as unknown as APIInteraction;

export const bodyOf = (response: APIInteractionResponse) =>
  ("data" in response ? response.data : {}) as {
    readonly content?: string;
    readonly flags?: number;
    readonly embeds?: ReadonlyArray<{
      readonly description?: string;
      readonly footer?: { readonly text: string };
    }>;
    readonly components?: APIMessageTopLevelComponent[];
  };

export const textOf = (value: unknown): string => JSON.stringify(value);

export const customIds = (value: unknown): ReadonlyArray<string> =>
  [...textOf(value).matchAll(/"custom_id":"([^"]+)"/g)].map(([, id = ""]) => id);
