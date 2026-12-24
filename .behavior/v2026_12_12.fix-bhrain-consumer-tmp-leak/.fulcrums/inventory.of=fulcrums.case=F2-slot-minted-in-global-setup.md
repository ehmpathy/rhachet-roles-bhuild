# F2 — the shared template slot is minted in an acceptance globalSetup

## .the fork

the template is shared by every jest worker (one `pnpm install` per run, not per suite). `genTempDir` mints a unique name per call, so workers cannot each call it and agree on one dir.

- **A** — a repo-local globalSetup runs the test-fns autoprune setup, then mints ONE empty slot via `genTempDir` and hands its path to the workers by env. workers claim + build lazily inside it
- **B** — build the whole template in globalSetup
- **C** — the claim winner mints via `genTempDir` and writes a pointer file at a fixed path

## .taken — A

- B pays the install (~35s unloaded, several times that loaded) on every acceptance run, even a scoped run with no journey suite in it
- C's pointer and lock sit at a fixed path outside the run-stamped tree, so they leak — the same defect, smaller
- A's slot is an empty dir: free to mint, reclaimed with the run; the claim + ready marker live inside it, so they go too

## .rework — clean

- the slot env key is read in one place (`findsertBhrainConsumerTemplate`)

## .confidence — 85%, why not higher

- rests on env inheritance from the main process to workers; test-fns cites probe evidence for it (`getOneRunId.d.ts`, `RUN_ID_ENV_KEY`), not yet re-proven here

## .where

- `blackbox/role=behaver/.test/skill.init.behavior.guards.journey.ts:389-417` · a new acceptance globalSetup module

## .verdict

(open)
