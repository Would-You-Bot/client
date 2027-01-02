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
  withOthers = false,
): Command => ({
  data: commandData(name, description, { localizations, everywhere: !withOthers, withOthers }),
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
        yield* addReactions(message, sent);
      }),
    );
  }),
});

export const questionCommands: ReadonlyArray<Command> = [
  questionCommand("wouldyourather", "wouldyourather", "Gives you a 'Would You Rather' question", {
    de: "Gibt dir eine „Würdest du lieber“-Frage",
    "es-ES": "Te da una pregunta de Qué prefieres",
    fr: "Te donne une question Tu préfères",
    it: "Ti dà una domanda di Preferiresti",
  }),
  questionCommand("neverhaveiever", "neverhaveiever", "Gives you a 'Never Have I Ever' question", {
    de: "Gibt dir eine „Ich habe noch nie“-Aussage",
    "es-ES": "Te da una frase de Yo nunca",
    fr: "Te donne une phrase Je n'ai jamais",
    it: "Ti dà una frase di Non ho mai",
  }),
  questionCommand("whatwouldyoudo", "wwyd", "Gives you a 'What Would You Do' question", {
    de: "Gibt dir eine „Was würdest du tun“-Frage",
    "es-ES": "Te da una pregunta de Qué harías",
    fr: "Te donne une question Que ferais-tu",
    it: "Ti dà una domanda di Cosa faresti",
  }),
  questionCommand("truth", "truth", "Gives you a random truth question to answer", {
    de: "Gibt dir eine zufällige Wahrheitsfrage",
    "es-ES": "Te da una pregunta de verdad aleatoria para responder",
    fr: "Te donne une question Vérité au hasard",
    it: "Ti dà una verità casuale a cui rispondere",
  }),
  questionCommand("dare", "dare", "Gives you a random dare to answer", {
    de: "Gibt dir eine zufällige Pflichtaufgabe",
    "es-ES": "Te da un reto aleatorio para cumplir",
    fr: "Te donne une action au hasard",
    it: "Ti dà un obbligo casuale da eseguire",
  }),
  questionCommand("random", "random", "Gives you a random truth or dare question to answer", {
    de: "Gibt dir zufällig eine Wahrheitsfrage oder eine Pflichtaufgabe",
    "es-ES": "Te da una verdad o un reto al azar",
    fr: "Te donne une action ou une vérité au hasard",
    it: "Ti dà una verità o un obbligo a caso",
  }),
  questionCommand("topic", "topic", "Gives you a random topic to talk about", {
    de: "Gibt dir ein zufälliges Gesprächsthema",
    "es-ES": "Te da un tema aleatorio sobre el que hablar",
    fr: "Te donne un sujet de discussion au hasard",
    it: "Ti dà un argomento casuale su cui parlare",
  }),
  questionCommand(
    "mostlikelyto",
    "mostlikelyto",
    "Gives you a 'Most Likely To' question to vote on",
    {
      de: "Gibt dir eine „Wer würde am ehesten“-Frage zum Abstimmen",
      "es-ES": "Te da una pregunta de Quién es más probable para votar",
      fr: "Te donne une question Qui est le plus susceptible avec un vote",
      it: "Ti dà una domanda di Chi è più probabile da votare",
    },
    true,
  ),
];
