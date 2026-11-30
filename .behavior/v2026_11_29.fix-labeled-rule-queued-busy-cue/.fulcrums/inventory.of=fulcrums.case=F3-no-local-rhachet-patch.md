# F3 — no local patch of rhachet in this repo

## .the fork

- **a.** pnpm-patch rhachet@1.54.4 here with the labeled-rule regex, and clamp it in this repo
- **b.** leave the rule to rhachet#735; this repo owns the reason only

## .taken: b

- the screen read runs in the **receiver** seat's rhachet, in the receiver's tree. a patch here reaches only seats booted in this repo, never the salespages crews the wish names
- rhachet runs a bun-compiled `bin/run.bun`, so a dist patch alone is dead on the live path (#755). a local cure needs a rebuilt `.bc` per version, a cost every rhachet bump pays again
- the cure already sits in rhachet#735 (open, checks green, merge conflict), asked for release by rhachet#878

## .rework: clean

a patch is an additive file plus one `patchedDependencies` line.

## .confidence: 80%, why below 93%

the wish's clamp ("a screen whose top rule reads `──…── director ─` reads focus input") cannot pass in a bhuild test until rhachet ships #735. that clamp is owed by rhachet#735; this pull clamps only its own reason.

## .where

`package.json` (unchanged) · rhachet#735

## .verdict

ruled by the director, 2026-11-30: rhachet#735 merged and released in 1.54.8. this pull bumps the
devDep and the peer floor to 1.55.0 and clamps the labeled read in
`src/.test/rhachetCloneInputState.integration.test.ts`. no local patch was ever owed.
