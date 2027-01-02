import type { Guild, ReplayChannel } from "@would-you/domain";

export interface Cooldown {
  readonly key: string;
  readonly durationMs: number;
  readonly message: string;
}

interface Use {
  readonly guild: Guild;
  readonly userId: string;
}

export const commandCooldown = ({ guild, userId }: Use, command: string): Cooldown => {
  const perCommand = guild.commandType === "Command";
  const owner = guild.commandBy === "Guild" ? guild.guildId : userId;
  return {
    key: `command:${guild.guildId}:${owner}${perCommand ? `:${command}` : ""}`,
    durationMs: guild.commandCooldownMs,
    message: perCommand ? "You can use this command again" : "You can use commands again",
  };
};

export const replayCooldown = (
  { guild, userId }: Use,
  channelId: string,
  channels: ReadonlyArray<ReplayChannel>,
): Cooldown | null => {
  const message = "You can use this button again";
  const channel =
    guild.replayType === "Channels"
      ? channels.find((candidate) => candidate.channelId === channelId)
      : undefined;
  const owner = guild.replayBy === "Guild" ? guild.guildId : userId;
  if (channel !== undefined) {
    return {
      key: `replay:${guild.guildId}:${owner}:${channelId}`,
      durationMs: channel.cooldownMs,
      message,
    };
  }
  return guild.replayType === "Channels" && guild.replayBy === "User"
    ? null
    : { key: `replay:${guild.guildId}:${owner}`, durationMs: guild.replayCooldownMs, message };
};
