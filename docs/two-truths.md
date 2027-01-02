# Two Truths and a Lie

`/twotruths` opens a form for two truths and a lie. The bot posts them in random order and the others guess. The author reveals the answer, then anyone can start their own round with a button.

## The answer and the text

- The three statements are never saved. They are only in the Discord message, and the bot reads them from there when it updates the message. Deleting the message deletes the text.
- `two_truths_rounds` has the number of the lie, and `two_truths_guesses` has one guess per person. Before the answer is revealed, the message only shows how many people guessed, and no button id depends on the answer.
- A round is deleted one day after it was revealed, and after seven days in any case. That is long before the nightly job that makes user ids anonymous, so it does not need to know these tables.

## When it is revealed

The author can reveal at any time. 24 hours after the start, anyone can, with any button of the round. In servers with the bot, a job also does it every five minutes, because the bot can edit its messages there. In direct messages, group chats and servers without the bot it can only edit a message when someone presses a button.

The deadline is a column, so restarts change nothing.

## Rules

- The author can't guess. Everyone else has one guess and can change it until the answer is revealed.
- There are no points and no leaderboard.
- People who turned on `/privacy` are counted but not named.
- Writing needs the permission to send messages in the channel. Links are refused and Markdown is shown as plain text.
- `/settings utility` turns the game off in a server. Rounds that are already running can still be finished.
- The command is not offered in direct messages with the bot, because nobody else is there to guess.
- If Discord shows a round only to its author, which happens in servers that restrict apps added by users, the round is deleted and the author is told.
