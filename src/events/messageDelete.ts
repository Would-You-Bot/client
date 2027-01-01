import type { Event } from "../interfaces";
import { clearWelcomeEmbedPreviewByMessageId } from "../buttons/welcomeMessages/welcomeEmbedEdit";

const event: Event = {
  event: "messageDelete",
  execute: async (_client, message) => {
    if (message?.id) clearWelcomeEmbedPreviewByMessageId(message.id);
  },
};

export default event;
