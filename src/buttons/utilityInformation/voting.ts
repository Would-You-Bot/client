import { ContainerBuilder } from "discord.js";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";

const button: Button = {
  name: "voting",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const customId = interaction.customId.split("_") as any;
    const t = (key: string, data?: Record<string, any>) =>
      client.translation.get(guildDb?.language, key, data);

    await interaction.deferUpdate();

    const added = await client.voting.addVote(
      customId[1],
      interaction.user.id,
      customId[3],
    );
    if (!added) {
      await interaction.followUp(
        v2(notice(t("Voting.VotingResultsError"), "danger"), true),
      );
      return;
    }

    const vote = await client.voting.getRawVotingResults(customId[1]);
    if (!vote) {
      await interaction.followUp(
        v2(notice(t("Voting.VotingResultsError"), "danger"), true),
      );
      return;
    }

    const option1Votes = vote.option_1 || 0;
    const option2Votes = vote.option_2 || 0;
    const totalVotes = vote.all_votes || 0;
    const percent1 =
      totalVotes > 0 ? Math.round((option1Votes / totalVotes) * 100) : 0;
    const percent2 = totalVotes > 0 ? 100 - percent1 : 0;
    const isNhie = vote.type === "neverhaveiever";
    const label1 = t(
      isNhie ? "Voting.Results.have" : "Voting.Results.option1",
    );
    const label2 = t(
      isNhie ? "Voting.Results.haveNot" : "Voting.Results.option2",
    );
    const optionChosen = customId[3] === "0" ? label1 : label2;

    const replyContent = [
      t("Voting.Results.youVoted", { option: optionChosen }),
      "",
      `**${label1}:** ${option1Votes} (${percent1}%)`,
      `**${label2}:** ${option2Votes} (${percent2}%)`,
    ].join("\n");

    const rawComponent: any = interaction.message?.components?.[0];
    const data =
      typeof rawComponent?.toJSON === "function"
        ? rawComponent.toJSON()
        : rawComponent;

    let resultEnabled = false;
    if (data?.type === 17) {
      for (const child of data.components ?? []) {
        if (child.type !== 1) continue;
        for (const component of child.components ?? []) {
          if (
            typeof component.custom_id === "string" &&
            component.custom_id.startsWith("result_") &&
            component.disabled
          ) {
            component.disabled = false;
            resultEnabled = true;
          }
        }
      }
    }

    if (resultEnabled) {
      await interaction.editReply(v2(new ContainerBuilder(data)));
    }

    await interaction.followUp(v2(notice(replyContent, "info"), true));
  },
};

export default button;
