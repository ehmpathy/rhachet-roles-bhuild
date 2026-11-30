# F9 — the hook manifest is read from its comment index

## .the fork

- **a.** `getRepoClaudeHooks` reads the `# event · matcher · timeout · author · command` comment line
  above each hook
- **b.** it reads the exec line below each comment, and parses the command from it

## .taken: a

- rhachet writes each comment line and its exec line as one pair, in one render
- the comment line has a plain separator; the exec line is a shell line whose shape is rhachet's to
  change
- a test of the exec line would test rhachet's render, not this repo's hook declarations

## .rework: clean

one reader, `blackbox/.test/infra/getRepoClaudeHooks.ts`; every caller reads its result, not the
manifest.

## .confidence: 75%, why low

if rhachet ever writes a comment that drifts from its exec line, (a) would read a hook that does not
run. no such drift is known, and rhachet owns that pair.

## .where

5.3 verification, l3 `enroll-verif-test-intent`, i004

## .verdict

open, for the director in the pull
