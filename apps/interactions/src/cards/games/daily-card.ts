import type { QuestionMode } from "@would-you/domain";
import { QUESTION_TITLES } from "../../constants/questions.ts";
import type { OutgoingMessage } from "../../types/message.ts";
import { text } from "../../utils/components.ts";
import type { DrawnQuestion } from "../../utils/questions.ts";
import { GameCard, type RenderOptions } from "./game-card.ts";

const capitalize = (value: string) => `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;

export class DailyCard extends GameCard {
  readonly #roleId: string | null;

  constructor(question: DrawnQuestion, mode: QuestionMode, roleId: string | null) {
    super({
      description: question.formatted,
      card: { title: QUESTION_TITLES[question.type] },
      footer: { text: `Daily Message | Type: ${capitalize(mode)} | ID: ${question.id}` },
    });
    this.#roleId = roleId;
  }

  override toMessage(options: RenderOptions = {}): OutgoingMessage {
    const message = super.toMessage(options);
    if (this.#roleId === null) return message;
    const mention = `<@&${this.#roleId}>`;
    return {
      ...message,
      ...(options.format === "v2"
        ? { components: [text(mention), ...(message.components ?? [])] }
        : { content: mention }),
      allowed_mentions: { parse: [], roles: [this.#roleId] },
    };
  }
}
