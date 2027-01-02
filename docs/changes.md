# What changed from the old bot

## On purpose

- Game messages are embeds again. Settings stay Components V2.
- Higher or Lower pictures are new. Both sides share one layout, long names wrap, and photos are cropped instead of stretched. The losing picture shows the real answer.
- 172 Higher or Lower items are left out of new games, because their photos on the website are cut off. They are marked `incompleteImage` in `packages/content/data/higher-lower.json`. Replace the files and remove the mark to bring them back.
- The joined and left server logs show the total server count again.
- Question modes are respected. The old bot always used custom questions once a server had one. Regular now means none of them, and mixed means about half.
- A daily message that cannot be sent because of a missing channel or permission turns itself off and explains why after the next command.
- Daily messages more than 30 minutes late are dropped.
- Premium servers do not get the same daily question again until all were used.
- Settings and custom question buttons check permissions, not only the commands.
- Welcome messages never ping everyone.
- Results can be opened once somebody has voted, also for Never Have I Ever.
- Error messages show an id instead of a stack trace.
- `/info` shows shards instead of memory.
- Custom questions can have up to 1,500 characters.
- Questions that don't fit a server full of strangers are gone, and so are questions that were in the list twice. Every question and text was reviewed in all languages, see [translations](translations.md).
- `/guide` has five pages.
- `/mostlikelyto` is new. People vote for someone in the channel. Results show how many votes each person got, never who voted for whom. Nobody can vote for bots, for people who can't see the channel or for people who turned on `/privacy`. In the Classic style it keeps its menu, because reactions can't stand for people.

## Message styles

A server picks one of three styles in `/settings utility` under "Message Style". It is the column `message_style`.

| Style   | Questions                                        | Daily messages, Higher or Lower, leaderboard |
| ------- | ------------------------------------------------ | -------------------------------------------- |
| Regular | Embed with buttons below it. The default.        | Embed                                        |
| Card    | Components V2 card with the buttons inside it    | Components V2 card                           |
| Classic | The same embed with reactions instead of buttons | Embed                                        |

Servers that had Classic Mode on keep it. Direct messages always use Regular. Messages that were already sent keep their style.

## Old page buttons

Page buttons of the old leaderboard and custom question lists kept their state in memory and already stopped working after every restart. They answer "Please use the command again".

## Dropped from the data

- The unused fields `debugMode`, `voteCooldown`, `votingCooldown`, `dailyDay`, `wouldyou` and `until`.
- Used questions of servers that have no profile, and repeated entries.
- Custom questions of the removed type `nsfw`.

## Old bugs that must not come back

The history of the old bot was checked for earlier fixes.

| Old bug                                                                           | What prevents it now                                           |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Mentions in server names or questions pinged people                               | Every message sets `allowed_mentions`                          |
| Cooldowns ignored "per user" or started twice per channel                         | One cooldown key per setting, started atomically in Postgres   |
| Buttons skipped the cooldown or the permission check                              | Access and cooldown are part of every handler                  |
| Votes counted for the wrong option, percentages off                               | Typed options, percentages always add up to 100                |
| Results failed after a restart                                                    | Votes are only in Postgres                                     |
| User installed apps crashed without a server                                      | `guild` can be null and every handler has to deal with it      |
| Languages other than English used English questions                               | One translation table for all five languages                   |
| Welcome type applied to every channel                                             | Checked against the welcome channel, covered by a test         |
| Import created questions twice, export produced broken JSON                       | Parsed with a schema, exported with `JSON.stringify`           |
| Daily message named the thread with the wrong month or had the wrong webhook name | Local date of the server, name set on every message            |
| Daily messages continued after the bot left                                       | Turned off and webhooks removed on leave                       |
| Missing time zones and `24:00`                                                    | Repaired by the migration, checked when saved                  |
| Leaderboard showed undefined or zero scores                                       | `NOT NULL` columns, zero scores left out                       |
| Memory leaks from caches and page timers                                          | No server cache beyond a summary, no page state in memory      |
| Renewed servers lost premium, so their daily avatar and name were ignored         | Premium and its end date are saved together, migration fixed   |
| Premium stopped for an hour or more at every renewal, until Stripe was paid       | Premium stays on while Stripe still charges the renewal        |
| A server could get a second subscription while its renewal was open               | The checkout also asks Stripe                                  |
| Premium bought on Discord stopped after 30 days although it was still paid        | Ongoing Discord subscriptions are renewed every 10 minutes     |
| Losing Discord premium also removed premium paid with Stripe or given for life    | Premium ends only when nothing else pays for the server        |
| The website login failed when Stripe did not answer                               | The Stripe customer is created at the checkout                 |
| Higher or Lower edited its first message too early and could lose the game        | The game is the first message, nothing is overwritten          |
| Nobody knew which questions are popular                                           | Sent questions, votes and answers are counted, see `stats.md`  |
| The avatar of daily messages only showed after Discord was restarted              | The webhook itself has the avatar, the link is only a fallback |
| The bot welcomed bots                                                             | Bots are ignored                                               |
