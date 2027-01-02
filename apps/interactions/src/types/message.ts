import type { RawFile } from "@discordjs/rest";
import type {
  APIAllowedMentions,
  APIComponentInContainer,
  APIEmbed,
  APIMessageTopLevelComponent,
  MessageFlags,
} from "discord-api-types/v10";

export interface MessageBody {
  readonly content?: string | null;
  readonly embeds?: APIEmbed[];
  readonly components?: APIMessageTopLevelComponent[];
  readonly flags?: MessageFlags;
  readonly allowed_mentions?: APIAllowedMentions;
  readonly attachments?: { id: string; filename: string }[];
}

export interface OutgoingMessage extends MessageBody {
  readonly files?: RawFile[];
}

export type PanelChild = APIComponentInContainer;
