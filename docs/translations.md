# Translations

Questions live in `packages/content/data/questions.json`, all other text in `packages/content/data/languages`. Command descriptions are in `apps/interactions/src/commands`.

English is the source. Every question needs all four translations. `pnpm --filter @would-you/content test` checks the rules marked with ✓.

The bot reads the questions from Postgres. After a change, run `pnpm --filter @would-you/migrate seed`: it updates the table and removes questions that are no longer in the file. Keep the `id` of a question when you reword it, its statistics belong to it.

## Questions

The bot is an icebreaker for Discord servers. People who have never met answer in public, and some of them are teenagers. A question fits when a stranger could answer it without regretting it later.

Don't add questions about:

- sex, nudity, bodies or how someone looks
- gender, sexuality, religion, politics or health
- trauma, self-harm, death of loved ones or eating habits
- crimes, alcohol, drugs, weapons or gambling
- private information such as birthday, address, school, income or messages and photos on someone's phone
- who someone likes least, or anything else that singles out a person in the server

Dares have to work from home, alone and in a text or voice channel. They must not be dangerous, disgusting or a bother for someone outside the chat.

Most Likely To questions are answered with the name of someone in the chat, so nobody may mind winning. Only flattering, silly or harmless things fit. Leave out everything above, and also love lives, who is lazy, rude or bad at something that matters, and anything you could only know about a person in private. In English they start with `Who's most likely to …?`. ✓

Words for the winner should fit everyone: "save the world with superpowers" instead of "become a superhero".

## Every language

- Write what a native speaker would say in a chat. Translate the meaning, not the words.
- Talk to one person, informally. ✓
- Keep it gender-neutral where the language allows it without slashes or special characters.
- Keep names of games, brands, commands, placeholders such as `{user}` and Markdown as they are. ✓
- Use sentence case, also in titles and buttons.
- Questions end with a question mark, statements and dares with a period. ✓
- Use numbers and currency like the source (`$1,000` becomes `1.000 $` or the local form).

Would You Rather questions are split into two options at the word for "or". So there is exactly one "or" in the question, apart from text in parentheses. Options don't contain another one: write "and", or name one thing instead of two. Both options use the same grammatical form. ✓

## German

|                   |                                                                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form of address   | du, lowercase                                                                                                                                                                                                                                            |
| Would You Rather  | `Würdest du lieber … oder …?`, also `Hättest du lieber`, `Wärst du lieber`, `Wäre es dir lieber, wenn … oder wenn …?`                                                                                                                                    |
| Never Have I Ever | `Ich habe noch nie …`, `Ich bin noch nie …`, `Ich war noch nie …`                                                                                                                                                                                        |
| What Would You Do | `Was würdest du tun, wenn …?` with Konjunktiv II                                                                                                                                                                                                         |
| Most Likely To    | `Wer würde am ehesten …?` with the infinitive, reflexive verbs as `Wer würde sich am ehesten …?`                                                                                                                                                         |
| Dares             | Imperative singular: `Schick …`, `Sing …`                                                                                                                                                                                                                |
| Game names        | Würdest du lieber, Ich habe noch nie, Was würdest du tun, Wahrheit, Pflicht, Thema, Wer würde am ehesten, Höher oder niedriger, „Zwei Wahrheiten, eine Lüge“                                                                                             |
| Words             | server = Server, channel = Kanal, role = Rolle, thread = Thread, daily message = tägliche Nachricht, welcome message = Willkommensnachricht, cooldown = Cooldown, custom = eigene, question = Frage, leaderboard = Bestenliste, settings = Einstellungen |

## Spanish

|                   |                                                                                                                                                                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form of address   | tú, neutral Spanish that works in Spain and Latin America                                                                                                                                                                                                         |
| Would You Rather  | `¿Preferirías … o …?` (`u` before o-)                                                                                                                                                                                                                             |
| Never Have I Ever | `Nunca he …`, `Nunca me he …`                                                                                                                                                                                                                                     |
| What Would You Do | `¿Qué harías si …?` with subjunctive                                                                                                                                                                                                                              |
| Most Likely To    | `¿Quién es más probable que …?` with subjunctive                                                                                                                                                                                                                  |
| Dares             | Imperative tú: `Envía …`, `Canta …`                                                                                                                                                                                                                               |
| Game names        | Qué prefieres, Yo nunca, Qué harías, Verdad, Reto, Tema, Quién es más probable, Mayor o menor, Dos verdades y una mentira                                                                                                                                         |
| Words             | server = servidor, channel = canal, role = rol, thread = hilo, daily message = mensaje diario, welcome message = mensaje de bienvenida, cooldown = tiempo de espera, custom = personalizado, question = pregunta, leaderboard = clasificación, settings = ajustes |

Questions open with `¿` and exclamations with `¡`. A condition comes before the opening mark: `Si pudieras volar, ¿adónde irías?` ✓

## French

|                   |                                                                                                                                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form of address   | tu                                                                                                                                                                                                                                                               |
| Would You Rather  | `Préférerais-tu … ou … ?`                                                                                                                                                                                                                                        |
| Never Have I Ever | `Je n'ai jamais …`, `Je ne suis jamais …`, `Je ne me suis jamais …`                                                                                                                                                                                              |
| What Would You Do | `Que ferais-tu si … ?` with imparfait                                                                                                                                                                                                                            |
| Most Likely To    | `Qui est le plus susceptible de … ?`, `d'` before a vowel                                                                                                                                                                                                        |
| Dares             | Imperative tu: `Envoie …`, `Chante …`                                                                                                                                                                                                                            |
| Game names        | Tu préfères, Je n'ai jamais, Que ferais-tu, Vérité, Action, Sujet, Qui est le plus susceptible, Plus ou moins, Deux vérités, un mensonge                                                                                                                         |
| Words             | server = serveur, channel = salon, role = rôle, thread = fil, daily message = message quotidien, welcome message = message de bienvenue, cooldown = temps d'attente, custom = personnalisé, question = question, leaderboard = classement, settings = paramètres |

There is a normal space before `?`, `!`, `:` and `;`. Apostrophes are straight (`'`). ✓

## Italian

|                   |                                                                                                                                                                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form of address   | tu                                                                                                                                                                                                                                                                            |
| Would You Rather  | `Preferiresti … o …?`                                                                                                                                                                                                                                                         |
| Never Have I Ever | `Non ho mai …`, `Non sono mai …`, `Non mi sono mai …`                                                                                                                                                                                                                         |
| What Would You Do | `Cosa faresti se …?` with congiuntivo                                                                                                                                                                                                                                         |
| Most Likely To    | `Chi è più probabile che …?` with congiuntivo                                                                                                                                                                                                                                 |
| Dares             | Imperative tu: `Invia …`, `Canta …`                                                                                                                                                                                                                                           |
| Game names        | Preferiresti, Non ho mai, Cosa faresti, Verità, Obbligo, Argomento, Chi è più probabile, Più o meno, Due verità e una bugia                                                                                                                                                   |
| Words             | server = server, channel = canale, role = ruolo, thread = thread, daily message = messaggio giornaliero, welcome message = messaggio di benvenuto, cooldown = tempo di attesa, custom = personalizzato, question = domanda, leaderboard = classifica, settings = impostazioni |
