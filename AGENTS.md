# Learning more about Effect

This repository uses the Effect Typescript library.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md` **completely**, and follow the links in the file when required.

If you need to learn more about particular Effect apis and concepts that the guide doesn't cover, search through the source code in `node_modules/effect/src`.

# Conventions

- No comments in code. Names and small functions explain it.
- Types, schemas, constants, utils, errors and services each live in their own folder.
- Every game message is a `GameCard` (`apps/interactions/src/cards/games`). Extend that class for a new game. Game messages are embeds, or Components V2 cards when the server's `messageStyle` is `card`. Settings are Components V2 and use `panel`.
- Custom ids of buttons are a public contract. Messages sent years ago still use them, so an id may be added but never renamed or removed. `apps/interactions/test/fixtures/old-custom-ids.ts` lists them.
- The gateway only forwards events. Bot logic belongs in `apps/interactions`.
- Tables are Drizzle schemas in `packages/database/src/schema`. After a change run `pnpm --filter @would-you/database generate`.
- Run `pnpm lint`, `pnpm check-types` and `pnpm test` before committing.
