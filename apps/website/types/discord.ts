export interface DiscordServer {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
}

export interface DiscordProfile {
  readonly id: string;
  readonly username: string;
  readonly avatar: string | null;
  readonly global_name: string | null;
}
