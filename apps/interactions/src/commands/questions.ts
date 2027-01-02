import type { LocalizationMap } from "discord-api-types/v10";
import { Effect } from "effect";
import { questionMessage } from "../cards/games/question-card.ts";
import { addReactions } from "../components/questions.ts";
import type { QuestionGameId } from "../constants/questions.ts";
import { Discord } from "../services/discord.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { reply, replyNotice } from "../utils/replies.ts";

const questionCommand = (
  name: string,
  game: QuestionGameId,
  description: string,
  localizations: LocalizationMap,
): Command => ({
  data: commandData(name, description, { localizations, everywhere: true }),
  access: "anyone",
  cooldown: true,
  run: Effect.fn(`commands.${name}`)(function* (context) {
    const message = yield* questionMessage(context, game);
    if (message === null) return replyNotice("There are no questions of this type yet.", "warning");
    if (message.reactions.length === 0) return reply(message.body);
    return reply(
      message.body,
      Effect.gen(function* () {
        const sent = yield* (yield* Discord).originalReply(context.interaction);
        yield* addReactions(sent.channel_id, sent.id, message.reactions);
      }),
    );
  }),
});

export const questionCommands: ReadonlyArray<Command> = [
  questionCommand("wouldyourather", "wouldyourather", "Gives you a 'Would You Rather' question", {
    de: "Erhalte eine Würdest du eher Frage",
    "es-ES": "Obtiene una pregunta ¿Qué prefieres?",
    fr: "Obtenez une question préférez-vous",
    it: "Ottieni una domanda Preferiresti",
  }),
  questionCommand("neverhaveiever", "neverhaveiever", "Gives you a 'Never Have I Ever' question", {
    de: "Bekomme eine nie habe ich jemals Nachricht",
    "es-ES": "Consigue un mensaje Nunca he tenido",
    fr: "Afficher une question que je n'ai jamais posée",
    it: "Ottieni un messaggio che non ho mai avuto",
  }),
  questionCommand("whatwouldyoudo", "wwyd", "Gives you a 'What Would You Do' question", {
    de: "Was würdest du in dieser Situation tun",
    "es-ES": "¿Qué harías en esta situación?",
    fr: "Que feriez-vous dans cette situation",
    it: "Cosa faresti in questa situazione",
  }),
  questionCommand("truth", "truth", "Gives you a random truth question to answer", {
    de: "Postet eine zufällige Wahrheitsfrage, die du beantworten musst",
    "es-ES": "Publica una pregunta de verdad aleatoria que debes responder",
    fr: "Publie une question de vérité aléatoire que vous devez répondre",
    it: "Pubblica una domanda di verità casuale che devi rispondere",
  }),
  questionCommand("dare", "dare", "Gives you a random dare to answer", {
    de: "Gibt dir eine zufällige pflicht Aufgabe, die du beantworten musst",
    "es-ES": "Publica un reto aleatorio que tienes que cumplir",
    fr: "Publie un défi aléatoire que tu dois relever",
    it: "Pubblica una sfida casuale che devi affrontare",
  }),
  questionCommand("random", "random", "Gives you a random truth or dare question to answer", {
    de: "Posted eine zufällig Wahrheits- oder Pflichtfrage, die du beantworten musst",
    "es-ES": "Publica una pregunta de verdad o reto aleatoria que debes responder",
    fr: "Publie une question de vérité ou de défi aléatoire que vous devez répondre",
    it: "Pubblica una domanda di verità o di sfida casuale che devi rispondere",
  }),
  questionCommand("topic", "topic", "Gives you a random topic to talk about", {
    de: "Gibt dir ein zufälliges Thema, über das du sprechen kannst",
    "es-ES": "Te da un tema aleatorio sobre el que hablar",
    fr: "Vous donne un sujet aléatoire sur lequel parler",
    it: "Ti dà un argomento casuale su cui parlare",
  }),
];
