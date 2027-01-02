import type { QuestionMode } from "@would-you/domain";
import type { OutgoingMessage } from "../../types/message.ts";
import type { DrawnQuestion } from "../../utils/questions.ts";
import { GameCard } from "./game-card.ts";

const capitalize = (value: string) => `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;

export class DailyCard extends GameCard {
  readonly #roleId: string | null;

  constructor(question: DrawnQuestion, mode: QuestionMode, roleId: string | null) {
    super({
      description: question.formatted,
      footer: { text: `Daily Message | Type: ${capitalize(mode)} | ID: ${question.id}` },
    });
    this.#roleId = roleId;
  }

  override toMessage(): OutgoingMessage {
    const message = super.toMessage();
    return this.#roleId === null
      ? message
      : {
          ...message,
          content: `<@&${this.#roleId}>`,
          allowed_mentions: { parse: [], roles: [this.#roleId] },
        };
  }
}
