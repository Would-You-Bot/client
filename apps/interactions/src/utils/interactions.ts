import type { Guild } from "@would-you/domain";
import {
  type APIApplicationCommandInteractionDataBasicOption,
  type APIAttachment,
  type APIChatInputApplicationCommandInteraction,
  type APIInteraction,
  type APIMessage,
  type APIMessageComponentInteraction,
  type APIModalSubmitInteraction,
  ApplicationCommandOptionType,
  ApplicationIntegrationType,
  ChannelType,
  ComponentType,
  MessageFlags,
  PermissionFlagsBits,
} from "discord-api-types/v10";

const THREADS: ReadonlyArray<ChannelType> = [
  ChannelType.PublicThread,
  ChannelType.PrivateThread,
  ChannelType.AnnouncementThread,
];

export const isInstalledInServer = ({
  authorizing_integration_owners: owners,
  guild_id,
}: APIInteraction): boolean =>
  guild_id !== undefined &&
  (owners === undefined || owners[ApplicationIntegrationType.GuildInstall] !== undefined);

export const channelIdOf = (interaction: APIInteraction): string => interaction.channel?.id ?? "";

export const subcommandOf = ({ data }: APIChatInputApplicationCommandInteraction): string | null =>
  data.options?.find(({ type }) => type === ApplicationCommandOptionType.Subcommand)?.name ?? null;

const optionsOf = (
  interaction: APIChatInputApplicationCommandInteraction,
): ReadonlyArray<APIApplicationCommandInteractionDataBasicOption> =>
  (interaction.data.options ?? []).flatMap((option) =>
    option.type === ApplicationCommandOptionType.Subcommand
      ? (option.options ?? [])
      : option.type === ApplicationCommandOptionType.SubcommandGroup
        ? []
        : [option],
  );

export const stringOption = (
  interaction: APIChatInputApplicationCommandInteraction,
  name: string,
): string | null => {
  const option = optionsOf(interaction).find((candidate) => candidate.name === name);
  return option?.type === ApplicationCommandOptionType.String ? option.value : null;
};

export const attachmentOption = (
  interaction: APIChatInputApplicationCommandInteraction,
  name: string,
): APIAttachment | null => {
  const option = optionsOf(interaction).find((candidate) => candidate.name === name);
  return option?.type === ApplicationCommandOptionType.Attachment
    ? (interaction.data.resolved?.attachments?.[option.value] ?? null)
    : null;
};

export const selectedValues = (interaction: APIMessageComponentInteraction): ReadonlyArray<string> =>
  "values" in interaction.data ? interaction.data.values : [];

const modalFields = (interaction: APIModalSubmitInteraction) =>
  interaction.data.components.flatMap((component) =>
    component.type === ComponentType.Label
      ? [component.component]
      : component.type === ComponentType.ActionRow
        ? component.components
        : [],
  );

export const modalValue = (interaction: APIModalSubmitInteraction, id: string): unknown => {
  const field = modalFields(interaction).find((candidate) => candidate.custom_id === id);
  if (field === undefined) return undefined;
  return "values" in field ? field.values : "value" in field ? field.value : undefined;
};

export const modalText = (interaction: APIModalSubmitInteraction, id: string): string => {
  const value = modalValue(interaction, id);
  return typeof value === "string" ? value.trim() : "";
};

export const modalList = (interaction: APIModalSubmitInteraction, id: string): ReadonlyArray<string> => {
  const value = modalValue(interaction, id);
  return Array.isArray(value) ? value.map(String) : [];
};

export const modalAttachment = (interaction: APIModalSubmitInteraction, id: string): APIAttachment | null => {
  const [attachmentId] = modalList(interaction, id);
  return attachmentId === undefined ? null : (interaction.data.resolved?.attachments?.[attachmentId] ?? null);
};

const hasPermission = (interaction: APIInteraction, permission: bigint): boolean => {
  const granted = BigInt(interaction.member?.permissions ?? "0");
  return (granted & (permission | PermissionFlagsBits.Administrator)) !== 0n;
};

export const canManage = (interaction: APIInteraction, guild: Guild): boolean =>
  hasPermission(interaction, PermissionFlagsBits.ManageGuild) ||
  (guild.settingsRoleId !== null && (interaction.member?.roles.includes(guild.settingsRoleId) ?? false));

export const canSendMessages = (interaction: APIInteraction): boolean => {
  if (interaction.guild_id === undefined) return true;
  const type = interaction.channel?.type;
  return hasPermission(
    interaction,
    type !== undefined && THREADS.includes(type)
      ? PermissionFlagsBits.SendMessagesInThreads
      : PermissionFlagsBits.SendMessages,
  );
};

export const isV2 = (message: Pick<APIMessage, "flags"> | undefined): boolean =>
  ((message?.flags ?? 0) & MessageFlags.IsComponentsV2) !== 0;
