import { captureException, withScope } from "@sentry/node";
import amqplib, { type MessageProperties } from "amqplib";
import type { ContainerBuilder } from "discord.js";
import type { IQueueMessage, Result } from "../global";
import { Colors, panel, v2 } from "./Components";
import { formatRatherQuestion } from "./Functions/ratherFormat";
import QueueError from "./Error/QueueError";
import type { WebHookCompatibleChannel } from "./webhookHandler";
import type WouldYou from "./wouldYou";

export default class DailyMessage {
  private client: WouldYou;
  constructor(client: WouldYou) {
    this.client = client;
  }
  /**
   * Start the daily message Schedule
   */
  async listen() {
    let username = process.env.RABBITMQ_DEFAULT_USER!
    let password = process.env.RABBITMQ_DEFAULT_PASS!
    username = encodeURIComponent(username)
    password = encodeURIComponent(password)

    const URI = process.env.RABBITMQ_URL!;
    const connection = await amqplib.connect(URI, {
      clientProperties: {
        connection_name: `client-cluster-${this.client.cluster.id}`,
      },
    });
    const QUEUE = `cluster-${this.client.cluster.id}`;
    if (connection) {
      const channel = await connection.createChannel();
      if (channel) {
        channel.prefetch(1);
        await channel.assertQueue(QUEUE, {
          durable: false,
          deadLetterExchange: "DLX",
          deadLetterRoutingKey: "nVZzaJrwJ9",
        });
        channel.consume(QUEUE, async (message) => {
          if (message) {
            setTimeout(async () => {
              try {
                const result = await this.sendDaily(
                  <IQueueMessage>JSON.parse(message.content.toString()),
                  message.properties,
                );
                if (result.success) {
                  channel.ack(message);
                } else {
                  const error: QueueError = new QueueError(
                    "Could not acknowledge queue message",
                    {
                      error: result.error,
                      id: message.properties.messageId,
                      guildId: (
                        JSON.parse(message.content.toString()) as IQueueMessage
                      ).guildId,
                      context: message.properties.deliveryMode,
                    },
                  );
                  this.captureError(error, QUEUE);
                  this.handleReject(channel, error.causeError.message, message);
                }
              } catch (error) {
                this.handleReject(channel, (error as Error).message, message);
                this.captureError(error as Error, QUEUE);
              }
            }, 1000); // (NOTE) Update this to increase wait time
          }
        });
      }
    }
  }
  /**
   * @name sendDaily
   * @description handle the daily message and sent it to the webhookhandler.
   * @param message
   * @returns Promise<void>
   * @author Nidrux
   */
  private async sendDaily(
    message: IQueueMessage,
    properties: MessageProperties,
  ): Promise<Result<string>> {
    if (message.channelId == null) {
      return {
        success: false,
        error: new Error("No channel id provided by the queue message!"),
      };
    }
    if (!this.client.guilds.cache.has(message.guildId)) {
      return {
        success: false,
        error: new Error(
          `Wrong cluster: ${process.pid} - ${properties.messageId}`,
        ),
      };
    }

    const channel = await this.getDailyMessageChannel(message.channelId);
    const guildDb = await this.client.database
      .getGuild(message.guildId, false)
      .catch(() => null);
    const language = guildDb?.language ?? "en_EN";
    const type = message.type.toLowerCase();
    const formatted =
      guildDb?.wyrSplit && (type.includes("rather") || type.includes("wyr"))
        ? formatRatherQuestion(
            message.message[0],
            language,
            this.client.translation.get(language, "Rather.embed.uselessname2"),
          )
        : null;
    const card = this.buildEmbed(
      message.message[0],
      message.message[1],
      message.type,
      properties.messageId,
      message.role ?? undefined,
      formatted ?? undefined,
    );
    if (!card) {
      return {
        success: false,
        error: new Error(
          `Failed to build daily message embed for guild ${message.guildId}`,
        ),
      };
    }
    if (!channel.success) {
      return {
        success: false,
        error: new Error(
          `No channel has been fetched to post a daily message to! ${message.guildId}`,
          {
            cause: channel.error,
          },
        ),
      };
    }
    const result = await this.sendWebhook(channel.result, card, message);
    if (result.success) {
      // console.log("Sent webhook, first try");
      return { success: true, result: "I have send the webhook" };
    }
    return { success: false, error: result.error };
  }
  /**
   * @name getDailyMessageChannel
   * @param guild
   * @returns
   * @author Nidrux
   */
  private async getDailyMessageChannel(
    channelId: string,
  ): Promise<Result<WebHookCompatibleChannel>> {
    try {
      let channel = await this.client.channels.fetch(channelId);

      if (!channel)
        return { success: false, error: new Error("fetched channel is null") };

      // Ideally this should be checked for type compatibility
      // but it should work anyway
      channel = channel as WebHookCompatibleChannel;

      return { success: true, result: channel };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
  /**
   * @description Send the embed to the webhookhandler
   * @param WebHookCompatibleChannel
   * @param embed
   * @param guild
   * @returns Promise<void>
   * @author Nidrux
   */
  private async sendWebhook(
    channel: WebHookCompatibleChannel,
    card: ContainerBuilder,
    message: IQueueMessage,
  ): Promise<Result<string>> {
    const premium: boolean = (await this.client.premium.check(channel.guildId))
      .result;

    try {
      const result = await this.client.webhookHandler.handleWebhook(
        /// mhmmmm I'm in general btw @ debug // one sec
        channel,
        {
          ...v2(card),
          allowedMentions: message.role ? { roles: [message.role] } : undefined,
          avatarURL:
            message.webhook.avatar ||
            this.client.user?.displayAvatarURL({ forceStatic: false }),
          //   // Change fallback url in case bot pfp changes
          //   this.client.user?.displayAvatarURL({ forceStatic: false }) ||
          //   "https://wouldyoubot.gg/Logo.png"",
          // // Change fallback username in case bot username changes (in like 12 thousand years xD)
          username: message.webhook.name || "Would You", // Not sure if <User>#username is appropiate, might be better to use <User>#displayName
        },
        message,
        !premium,
      );
      return result;
    } catch (err) {
      console.log("error handling webhook");
      console.error(err);
      return { success: false, error: err as Error };
    }
  }
  /**
   *
   * @param question
   * @param id
   * @param type
   * @returns EmbedBuilder
   * @author Nidrux
   */
  private buildEmbed(
    question: string,
    id: number,
    type: string,
    qid: string,
    role?: string,
    formatted?: string,
  ): ContainerBuilder {
    console.log(
      `Building embed for daily message: ${question} | ID: ${id} | Type: ${type} | QID: ${qid}`,
    );
    return panel({
      description: `${role ? `<@&${role}>\n` : ""}${formatted ?? `**${question}**`}`,
      color: Colors.brand,
      footer: `Daily Message | Type: ${type.replace(/^\w/, (content) =>
        content.toUpperCase(),
      )} | ID: ${id}`,
    });
  }
  /**
   *
   * @param error
   * @param queue
   * @author Nidrux
   */
  private captureError(error: Error, queue: string): void {
    withScope((scope) => {
      scope.setLevel("fatal");
      scope.setTag("queue", queue);
      captureException(error);
    });
  }
  private handleReject(
    channel: amqplib.Channel,
    reason: string,
    message: amqplib.Message,
  ) {
    const headers = { rejectionCause: reason, cluster: this.client.cluster.id };
    channel.publish("DLX", "key", message.content, {
      headers: headers,
      messageId: message.properties.messageId,
    });
    channel.ack(message);
  }
}
