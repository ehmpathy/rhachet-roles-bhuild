# F8 — the timestamp gate stays on the 0.50.0 practice, with its repo-local additions

## .the fork

- **a.** keep `declapract-typescript-ehmpathy` at 0.50.0: the gate keeps its `.eco/*` exemption
  and its repo-local additions, and the repo brief stands unchanged
- **b.** take 0.51.1: keep the hook as the `husky` practice wrote it (zero exemptions, pinned by
  `.husky/check.timestamps.lock.sh`), and revise the brief to match

## .taken: a (reversed from b at 5.3 verification)

- (b) breaks the prioritizer: `ecowork.commit.integration.test.ts` `[case46]` goes red, since the
  pre-commit hook refuses `.eco/priority.csv`. the earlier claim that (b) "halts no commit here"
  was wrong: the suite commits the prioritizer's data through this repo's own pre-commit
- (b) also reds `check.timestamps.integration.test.ts` (9 thens) and `getTimestampFound`, which pin
  the repo-local additions 0.51.1 drops
- the bump is not needed for this wish: `rhachet` 1.54.4, which carries the `spawnedAt` the
  stale-bundle why reads, is pinned on its own line in `package.json`
- the lock's own words forbid a hand edit to the 0.51.1 gate, so the only clean path to (b) is an
  upstream exemption: caught as a reseed dream,
  `.dream/v2026_11_29.reseed.timestamp-gate-practice-lacks-the-eco-exemption.md`

## .rework: clean

`package.json` back to 0.50.0 (via `rhx set.package.upgrade`), and `.husky/*`, `.gitattributes`,
and the brief byte-equal to `origin/main`; the two hooks 0.51.1 added are removed. naught else
in the diff leaned on them.

## .confidence: 95%

low part: the practice owner may ship the exemption another way, and the next upgrade must check.

## .where

- `package.json`, `pnpm-lock.yaml`
- `.husky/*`, `.gitattributes`, `.agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md`

## .verdict

ruled at 5.3 verification by the suite: (b) reds `[case46]`; (a) taken.
