import {
  type APIMessageComponentInteraction,
  type APIUser,
  ComponentType,
  PermissionFlagsBits,
} from "discord-api-types/v10";

const SEES_CHANNEL = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.Administrator;

export const voteTarget = (
  { data }: APIMessageComponentInteraction,
  membersOnly: boolean,
): APIUser | null => {
  if (data.component_type !== ComponentType.UserSelect) return null;
  const [id = ""] = data.values;
  const user = data.resolved.users?.[id];
  const member = data.resolved.members?.[id];
  if (user === undefined || user.bot) return null;
  if (member === undefined) return membersOnly ? null : user;
  return (BigInt(member.permissions) & SEES_CHANNEL) === 0n ? null : user;
};
