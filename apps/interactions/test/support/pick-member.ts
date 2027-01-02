import type { APIInteraction, APIMessage } from "discord-api-types/v10";
import { press } from "./interactions.ts";

interface Picked {
  readonly id: string;
  readonly bot?: boolean;
  readonly permissions?: string | null;
}

type PressOptions = NonNullable<Parameters<typeof press>[2]>;

const VIEW_CHANNEL = String(1n << 10n);

export const pickMember = (
  voteId: string,
  { bot = false, id, permissions = VIEW_CHANNEL }: Picked,
  options: PressOptions,
  message: Partial<APIMessage> = {},
): APIInteraction => {
  const interaction = press(`votingMember_${voteId}`, message, options) as unknown as { data: object };
  return {
    ...interaction,
    data: {
      ...interaction.data,
      component_type: 5,
      values: [id],
      resolved: {
        users: { [id]: { id, username: "friend", discriminator: "0", global_name: null, avatar: null, bot } },
        ...(permissions === null ? {} : { members: { [id]: { permissions, roles: [] } } }),
      },
    },
  } as unknown as APIInteraction;
};
