import {
  type APIComponentInLabel,
  type APIInteractionResponseCallbackData,
  type APIModalInteractionResponseCallbackComponent,
  ComponentType,
  InteractionResponseType,
  MessageFlags,
} from "discord-api-types/v10";
import type { Tone } from "../constants/colors.ts";
import type { Reply } from "../types/handler.ts";
import type { MessageBody } from "../types/message.ts";
import { notice } from "./components.ts";

interface ModalField {
  readonly label: string;
  readonly description?: string;
  readonly component: APIComponentInLabel;
}

type After = NonNullable<Reply["after"]>;

const withAfter = (response: Reply["response"], after?: After): Reply =>
  after === undefined ? { response } : { response, after };

const callbackData = ({ content, ...body }: MessageBody): APIInteractionResponseCallbackData => ({
  ...body,
  ...(content == null ? {} : { content }),
});

export const reply = (body: MessageBody, after?: After): Reply =>
  withAfter({ type: InteractionResponseType.ChannelMessageWithSource, data: callbackData(body) }, after);

export const replyNotice = (message: string, tone: Tone = "info"): Reply => reply(notice(message, tone));

export const update = ({ flags = 0, ...body }: MessageBody, after?: After): Reply =>
  withAfter(
    {
      type: InteractionResponseType.UpdateMessage,
      data: { ...callbackData(body), flags: flags & ~MessageFlags.Ephemeral },
    },
    after,
  );

export const deferReply = (ephemeral: boolean, after: After): Reply => ({
  response: {
    type: InteractionResponseType.DeferredChannelMessageWithSource,
    ...(ephemeral ? { data: { flags: MessageFlags.Ephemeral } } : {}),
  },
  after,
});

export const deferUpdate = (after?: After): Reply =>
  withAfter({ type: InteractionResponseType.DeferredMessageUpdate }, after);

export const modal = (customId: string, title: string, fields: ReadonlyArray<ModalField>): Reply => ({
  response: {
    type: InteractionResponseType.Modal,
    data: {
      custom_id: customId,
      title: title.slice(0, 45),
      components: fields.map(
        ({ component, description, label }): APIModalInteractionResponseCallbackComponent => ({
          type: ComponentType.Label,
          label: label.slice(0, 45),
          ...(description === undefined ? {} : { description: description.slice(0, 100) }),
          component,
        }),
      ),
    },
  },
});
