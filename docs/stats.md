# Statistics

Everything is in Postgres. Two views answer the usual questions:

| View                 | One row per          | Columns                                                                        |
| -------------------- | -------------------- | ------------------------------------------------------------------------------ |
| `question_stats`     | Question             | Times sent, servers, votes and reactions per option, all languages together    |
| `higher_lower_stats` | Higher or Lower item | Times shown, answers, how many guessed higher or lower, share of right answers |

```sql
SELECT question, sent, votes_one, votes_two FROM question_stats ORDER BY sent DESC LIMIT 20;
SELECT * FROM higher_lower_stats WHERE answered >= 20 ORDER BY correct_rate LIMIT 20;
```

Most Likely To votes are for people, so they are in `member_vote_entries` and not in `question_stats`. This counts how many people voted on each question, without looking at whom they chose:

```sql
SELECT question.question, count(DISTINCT entry.user_id) AS voters
FROM member_vote_entries AS entry
JOIN question_messages AS message ON message.id = entry.vote_id AND NOT message.custom
JOIN questions AS question ON question.id = message.question_id
GROUP BY question.id ORDER BY voters DESC LIMIT 20;
```

- `question_messages` has one row per sent question, with its language and place: `server`, `personal` (the bot is only installed by the user), `dm`, `group`, `daily` or `welcome`. Discord does not tell bots who saw a message, so "sent" is the closest number to views.
- A person counts once per question, with their latest vote, no matter how often they got the question.
- Votes from before January 2, 2027 were matched to their questions by reading the old messages in Discord (`pnpm --filter @would-you/migrate import-questions`, which continues where it stopped). Those rows are `imported`: their votes count, but not as sent. Messages that were deleted or that the bot cannot see are missing, and so are direct messages. `question_imports` has the result for each channel.
- Questions of a server itself (`custom`) are not part of `question_stats`.
- Reactions of classic questions and daily messages are read once, a day after sending, without the bot's own.
- Item ids are the ids in `packages/content/data/higher-lower.json`.
- Every night the user ids of votes and finished Higher or Lower games older than 12 months are replaced with random values. The numbers stay. The same happens to the people who got votes in Most Likely To.
- Two Truths and a Lie has no statistics of its own. `user_game_stats` counts how often its form was opened with the command (`command_uses`) and the button (`replay_uses`). See [Two Truths and a Lie](two-truths.md) for what is stored.
