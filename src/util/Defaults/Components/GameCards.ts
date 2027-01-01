import { ButtonBuilder, ButtonStyle, type CommandInteraction } from "discord.js";
import type WouldYou from "../../wouldYou";
import type { IGuildModel } from "../../Models/guildModel";
import { Colors, panel, type Row } from "../../Components";

export function promoButton(premium: boolean, randomValue: number) {
  if (premium) return null;
  if (randomValue < 3) {
    return new ButtonBuilder()
      .setLabel("Invite")
      .setStyle(ButtonStyle.Link)
      .setEmoji("1009964111045607525")
      .setURL(
        "https://discord.com/oauth2/authorize?client_id=981649513427111957&permissions=275415247936&scope=bot%20applications.commands",
      );
  }
  if (randomValue < 5) {
    return new ButtonBuilder()
      .setLabel("Premium")
      .setStyle(ButtonStyle.Link)
      .setEmoji("1256988872160710808")
      .setURL("https://wouldyoubot.gg/premium");
  }
  return null;
}

const gameStyles: Record<string, { label: string; color: number }> = {
  wyr: { label: "Would You Rather", color: Colors.brand },
  wouldyourather: { label: "Would You Rather", color: Colors.brand },
  truth: { label: "Truth", color: Colors.brand },
  dare: { label: "Dare", color: Colors.danger },
  nhie: { label: "Never Have I Ever", color: Colors.purple },
  neverhaveiever: { label: "Never Have I Ever", color: Colors.purple },
  wwyd: { label: "What Would You Do", color: Colors.warning },
  whatwouldyoudo: { label: "What Would You Do", color: Colors.warning },
  topic: { label: "Topic", color: Colors.info },
  random: { label: "Random", color: Colors.pink },
};

export function gameCard(
  interaction: CommandInteraction | any,
  id: string,
  question: string,
  type: string,
  rows: Row[] = [],
  description?: string,
) {
  const style = gameStyles[type] ?? {
    label: type.toUpperCase(),
    color: Colors.brand,
  };

  return panel({
    title: style.label,
    description: description ?? `**${question}**`,
    color: style.color,
    rows,
    footer: `Requested by ${interaction.user.username} • Type: ${type.toUpperCase()} • ID: ${id}`,
  });
}

function resolveLanguage(guildDb: IGuildModel, fallback = "en_EN") {
  return guildDb?.language != null ? guildDb.language : fallback;
}

export function higherLowerIntroCard(
  interaction: CommandInteraction | any,
  client: WouldYou,
  guildDb: IGuildModel,
) {
  const language = resolveLanguage(guildDb);
  return panel({
    title: client.translation.get(language, "HigherLower.initial.title"),
    description: client.translation.get(
      language,
      "HigherLower.initial.description",
    ),
    color: Colors.brand,
    footer: `Requested by ${interaction.user.username}`,
  });
}

export function higherLowerGameCard(
  client: WouldYou,
  guildDb: IGuildModel,
  interaction: CommandInteraction | any,
  game: any,
  rows: Row[] = [],
) {
  const language = resolveLanguage(guildDb);
  const history = game.items.history[game.items.history.length - 1];
  const description = client.translation.get(
    language,
    "HigherLower.description",
    {
      keyword: game.items.current.keyword,
      history: history.keyword,
      source: game.items.current.link || "https://wouldyoubot.gg/nolink",
      source2: history.link || "https://wouldyoubot.gg/nolink",
    },
  );

  return panel({
    title: "Higher or Lower",
    description,
    color: Colors.success,
    image: "attachment://game.png",
    rows,
    footer: `${interaction.user.tag} • Game ID: ${game.id}`,
    timestamp: true,
  });
}

export function higherLowerLoseCard(
  client: WouldYou,
  guildDb: IGuildModel,
  interaction: CommandInteraction | any,
  game: any,
  rows: Row[] = [],
) {
  const language = resolveLanguage(guildDb);
  return panel({
    title: client.translation.get(language, "HigherLower.game.title"),
    description: client.translation.get(
      language,
      "HigherLower.game.description",
      { score: game?.score },
    ),
    color: Colors.danger,
    image: "attachment://game.png",
    rows,
    footer: `${interaction.user.tag} • Game ID: ${game?.id}`,
    timestamp: true,
  });
}
