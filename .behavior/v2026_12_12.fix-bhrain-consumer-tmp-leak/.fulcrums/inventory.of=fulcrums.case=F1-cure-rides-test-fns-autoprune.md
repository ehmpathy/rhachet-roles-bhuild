# F1 — the cure rides test-fns autoprune, via a bump to 1.17.1

## .the fork

- **A** — bump `test-fns` 1.15.7 → 1.17.1 (latest; 1.17.0 introduced the autoprune hooks); wire `test-fns/autoprune.setup.jest` + `autoprune.teardown.jest`; mint the template via `genTempDir`, so the run's own teardown reclaims it
- **B** — keep 1.15.7; hand-roll a run id in a repo-local globalSetup and an `rmSync` in a repo-local globalTeardown

## .taken — A

- A is the paved path: `genTempDir` already makes the peer template in `blackbox/.test/infra/genConsumerRepo.ts:136`
- B is a twin of a tool that already exists (`rule.forbid.twin-tool-sprawl`, `rule.forbid.adhoc-gentempdir-reimpl`)
- A carries what B would have to rebuild: peer-run safety (a reclaim scoped by the name's run stamp), a 24h age gate for a killed run, the `TEST_FNS_KEEP` hatch, and a residue report

## .rework — clean

- A → B touches one config key pair plus one module; no caller hardens against either

## .confidence — 80%, why not higher

- the bump drags the extant `patches/test-fns@1.15.7.patch` along
  - its `pruneStale` half is subsumed: 1.17.0 ages by `stat.mtimeMs` (`pruneStale.js:244`)
  - its `initGitRepo` half is NOT in 1.17.0 (`initGitRepo.js:17` still drops the `spawnSync` status), nor on upstream main (`initGitRepo.ts:22`), so it must be re-patched onto the target; caught as a reseed dream to `ehmpathy/test-fns`
- 1.17.1's delta over 1.17.0 is a `repeatably` fix whose resnap migration is a no-op here (no `.repeatably` call in this repo); read via `gh api compare`
- other suites that call `genTempDir` move from a 7-day gate to a 24h gate; none is known to read a dir across runs, but that is unverified

## .where

- `package.json:72,125` · `patches/` · `jest.acceptance.config.ts`

## .verdict

(open)
