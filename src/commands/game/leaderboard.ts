import { SlashCommandBuilder } from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { Colors, notice, v2 } from "../../util/Components";
import { assignRanks } from "../../util/Functions/number";
import { UserModel } from "../../util/Models/userModel";
import Paginator from "../../util/pagination";

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Shows the top scores for a game")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Zeigt die Rangliste für ein Spiel an",
      "es-ES": "Muestra la lista de clasificación de un partido",
      fr: "Consulter le classement d'un jeu",
      it: "Mostra la classifica di un gioco",
    })
    .addStringOption((option) =>
      option
        .setName("game")
        .setDescription("Which game do you want leaderboards from?")
        .addChoices({
          name: "Higher or Lower",
          value: "higherlower",
        })
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("for")
        .setDescription("Pick what type of leaderboard you want to view")
        .addChoices(
          { name: "Global", value: "global" },
          { name: "Local", value: "local" },
        )
        .setRequired(true),
    ),

  execute: async (interaction, client, guildDb) => {
    const userDb = await client.database.getUser(interaction.user.id);

    if (!userDb) {
      await interaction.reply(
        v2(notice("An error occurred while fetching your data", "danger"), true),
      );
      return;
    }

    const language =
      guildDb?.language != null
        ? guildDb.language
        : userDb.language
          ? userDb.language
          : "en_EN";

    switch (interaction.options.getString("game")) {
      case "higherlower": {
        const page = new Paginator({
          user: interaction.user.id,
          client,
          timeout: 180000,
        });

        async function formatScores(entries: any[]) {
          const ranked = assignRanks(entries);
          return ranked.map(
            (s: any) =>
              `${s.rank}․ ${s.user === "Anonymous" ? s.user : `<@${s.user}>`} • **${s.score}** ${client.translation.get(
                language,
                "Leaderboard.points",
              )}`,
          );
        }

        switch (interaction.options.getString("for")) {
          case "global": {
            const data2 = await UserModel.find({
              "higherlower.highscore": { $gt: 1 },
            })
              .sort({ "higherlower.highscore": -1 })
              .limit(10)
              .lean();

            let data = await Promise.all(
              data2.map(async (u: any) => {
                const user = await client.database.getUser(u.userID, true);
                return user?.votePrivacy
                  ? { user: "Anonymous", score: u.higherlower.highscore }
                  : { user: u.userID, score: u.higherlower.highscore };
              }),
            );

            if (data.length === 0) {
              await interaction.reply(
                v2(
                  notice(
                    client.translation.get(language, "Leaderboard.none"),
                    "info",
                  ),
                  true,
                ),
              );
              return;
            }

            const lines = await formatScores(data);
            page.add({
              title: client.translation.get(language, "Leaderboard.global"),
              description: lines.join("\n"),
              color: Colors.brand,
            });

            const totalDocs = await UserModel.countDocuments({
              "higherlower.highscore": { $gt: 1 },
            });
            const totalPages = Math.ceil(totalDocs / 10) - 1;

            for (let i = 0; i < totalPages; i++) {
              page.add({
                title: client.translation.get(language, "Leaderboard.global"),
                color: Colors.brand,
              });
            }
            break;
          }

          case "local": {
            if (!interaction.guild) {
              await interaction.reply(
                v2(
                  notice(
                    "If you would like to check a server's leaderboard, run this in a server you and the bot share!",
                    "warning",
                  ),
                  true,
                ),
              );
              return;
            }

            const data = await Promise.all(
              guildDb.gameScores
                .filter((u: any) => u.higherlower >= 1)
                .sort((a: any, b: any) => b.higherlower - a.higherlower)
                .map(async (u: any) => {
                  const user = await client.database.getUser(u.userID, true);
                  return user?.votePrivacy
                    ? { user: "Anonymous", score: u.higherlower }
                    : { user: u.userID, score: u.higherlower };
                }),
            );

            if (data.length === 0) {
              await interaction.reply(
                v2(
                  notice(
                    client.translation.get(language, "Leaderboard.none"),
                    "info",
                  ),
                  true,
                ),
              );
              return;
            }

            const lines = await formatScores(data);
            const paginatedData = Array.from(
              { length: Math.ceil(lines.length / 10) },
              (_a, r) => lines.slice(r * 10, r * 10 + 10),
            );

            for (const entries of paginatedData) {
              page.add({
                title: client.translation.get(language, "Leaderboard.guild"),
                description: entries.join("\n"),
                color: Colors.brand,
              });
            }
            break;
          }
        }

        page.start(
          interaction,
          "leaderboard",
          interaction.options.getString("for"),
        );
        break;
      }
    }
  },
};

export default command;
