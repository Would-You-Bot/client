import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type WouldYou from "./wouldYou";
import { type PageData, pageCard, v2 } from "./Components";
import { assignRanks } from "./Functions/number";
import { UserModel } from "./Models/userModel";

export function paginationRow(index: number, total: number) {
  const atStart = index <= 0;
  const atEnd = index >= total - 1;
  const make = (
    customId: string,
    label: string,
    disabled: boolean,
  ) =>
    new ButtonBuilder()
      .setCustomId(customId)
      .setLabel(label)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled);

  return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    make("paginateFirst", "⏪", atStart),
    make("paginatePrev", "◀️", atStart),
    make("paginateNext", "▶️", atEnd),
    make("paginateLast", "⏩", atEnd),
  );
}

export function findPaginator(client: WouldYou, interaction: any) {
  const userId = interaction.user.id;
  const message = interaction.message;
  const messageId = message?.interactionMetadata?.id;
  const referenceId =
    message?.reference?.messageId ??
    message?.interactionMetadata?.interactedMessageId;

  const candidates: [string | null, string][] = [
    [null, `${userId}-${messageId}`],
    ["reference", `${userId}-reference-${referenceId}`],
    ["reference", `${userId}-reference`],
    ["leaderboard", `${userId}-leaderboard-${messageId}`],
    ["custom", `${userId}-custom`],
  ];

  for (const [type, key] of candidates) {
    const paginate = client.paginate.get(key);
    if (paginate) return { paginate, type, key };
  }

  return null;
}

export function resetPaginatorTimeout(
  client: WouldYou,
  key: string,
  paginate: any,
) {
  if (paginate.timeout) clearTimeout(paginate.timeout);
  paginate.timeout = setTimeout(() => {
    if (client.paginate.get(key)) client.paginate.delete(key);
  }, paginate.time || 180000);
}

export async function loadLeaderboardPage(
  client: WouldYou,
  guildDb: any,
  paginate: any,
  index: number,
) {
  if (paginate.countedPages.includes(index)) return;
  paginate.countedPages.push(index);

  let data: any;
  if (paginate.type === "global") {
    data = await UserModel.find({
      "higherlower.highscore": { $gt: 1 },
    })
      .sort({ "higherlower.highscore": -1 })
      .skip(index * 10)
      .limit(10)
      .lean();

    data = await Promise.all(
      data.map(async (u: any) => {
        const user = await client.database.getUser(u.userID, true);
        return user?.votePrivacy
          ? { user: "Anonymous", score: u.higherlower.highscore }
          : { user: u.userID, score: u.higherlower.highscore };
      }),
    );
  } else {
    data = await Promise.all(
      guildDb.gameScores
        .filter((u: any) => u.higherlower >= 1)
        .sort((a: any, b: any) => b.higherlower - a.higherlower)
        .slice(index * 10, index * 10 + 10)
        .map(async (u: any) => {
          const user = await client.database.getUser(u.userID, true);
          return user?.votePrivacy
            ? { user: "Anonymous", score: u.higherlower }
            : { user: u.userID, score: u.higherlower };
        }),
    );
  }

  const ranked = assignRanks(data, index * 10).map(
    (s: any) =>
      `${s.rank}․ ${s.user === "Anonymous" ? s.user : `<@${s.user}>`} • **${s.score}** ${client.translation.get(
        guildDb.language,
        "Leaderboard.points",
      )}`,
  );

  paginate.pages[index].description = ranked.join("\n");
}

export default class Paginator {
  private pages: PageData[];
  private client: WouldYou;
  private user: any;
  private page: number;
  private timeout: number | null;

  constructor({
    user,
    client,
    timeout,
  }: {
    user: any;
    client: WouldYou;
    timeout: number;
  }) {
    this.pages = [];
    this.client = client;
    this.user = user;
    this.page = 0;
    this.timeout = timeout;
  }

  add(page: PageData) {
    this.pages.push(page);
    return this;
  }

  async start(
    interaction: any,
    type: string | null,
    leaderboard: string | null = "none",
  ) {
    if (!interaction || !interaction.channelId || !this.pages.length) return;

    const total = this.pages.length;
    const card = pageCard(this.pages[0], 0, total, [paginationRow(0, total)]);

    const response: any = await interaction.reply({
      ...v2(card, true),
      withResponse: true,
    });

    const messageId = response?.resource?.message?.id ?? interaction.id;
    const key =
      type === "reference"
        ? `${this.user}-reference`
        : type === "custom"
          ? `${this.user}-custom`
          : type === "leaderboard"
            ? `${this.user}-leaderboard-${interaction.id}`
            : `${this.user}-${interaction.id}`;

    const paginate = {
      type: leaderboard,
      countedPages: [],
      pages: this.pages,
      page: this.page,
      message: messageId,
      channel: interaction.channelId,
      timeout: null as any,
      time: this.timeout || 180000,
    };

    this.client.paginate.set(key, paginate);
    resetPaginatorTimeout(this.client, key, paginate);
  }
}
