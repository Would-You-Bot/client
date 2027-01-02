import questions from "@would-you/content/data/questions.json";
import { assert, describe, it } from "vitest";
import { DAILY_QUESTION_ID, VOTE_GAMES } from "../constants/discord-preview";
import { pickRandom } from "../utils/pick-random";

describe("discord previews", () => {
  it("uses questions the bot really has", () => {
    assert.isTrue(questions.some(({ id }) => id === DAILY_QUESTION_ID));
    for (const game of Object.keys(VOTE_GAMES)) {
      assert.isTrue(
        questions.some(({ type }) => type === game),
        game,
      );
    }
  });

  it("never picks the same question twice", () => {
    const picked = pickRandom([1, 2, 3, 4], 4);
    assert.sameMembers([...picked], [1, 2, 3, 4]);
    assert.lengthOf(pickRandom([1], 4), 1);
  });
});
