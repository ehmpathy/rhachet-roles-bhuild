# F14: the bulletin hooks run the skill by its package path, from the repo root

## .the fork

the dispatcher's `onBoot` and `onTalk` hooks must run `bulletin.sh get`. how is it named?

- A. `bash ./node_modules/rhachet-roles-bhuild/dist/.../bulletin.sh get …` — direct, no rhachet header in the hook output
- B. `npx rhachet run --skill bulletin -- get …` — through rhachet, which prints its own header on each prompt
- C. `node -e "import('rhachet-roles-bhuild/cli')…"` — a ts port of `get`, as the radio and phone hooks do

## .taken: A

- **every dispatcher hook resolves from the same cwd.** the peer hooks (`radioTaskQueue`, `phoneNotifications`) are `node -e import('rhachet-roles-bhuild/cli')`, which resolves `node_modules` from the cwd exactly as `./node_modules/...` does. claude code runs each hook at the project root, so A and C fail or pass together; a seat outside the repo root fails all of them
- **B prints a header on every prompt.** the hook's stdout is what the brain reads, so a rhachet banner on each turn is noise the board must never add
- **C is a rewrite.** `get` lives in bash (F2); a ts port of it to change the path form is out of scope

## .rework

clean: one string per hook in `getDispatcherRole.ts`.

## .confidence: 85%

low by 15: a host that runs hooks from a subdir would break every dispatcher hook, not only these two. that is a rhachet hook contract, not a bulletin one.

## .verdict

the driver's call; disputed on review (i004: r10.blocker.3).

## .where

`src/domain.roles/dispatcher/getDispatcherRole.ts`.
