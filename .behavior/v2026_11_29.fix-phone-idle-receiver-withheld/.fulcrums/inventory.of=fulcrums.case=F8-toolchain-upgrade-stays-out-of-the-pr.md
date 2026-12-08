# F8 — the toolchain upgrade in this worktree stays out of the pr

- **fork:** (a) commit only the phone fix and its route; leave the uncommitted toolchain changes (`.husky/*`, `package.json`, `pnpm-lock.yaml`, `.gitattributes`, `.agent/.actors/**/settings.*`) unstaged · (b) ride them along in the same pr
- **taken:** (a). they are a partial declapract upgrade (`declapract-typescript-ehmpathy` 0.50.0 → 0.51.1, rhachet 1.51.0 → 1.54.5) that this route did not author. `.husky/pre-commit` sources `check.timestamps.lock.sh` and `check.secrets.sh`, and neither file is on disk, so the upgrade is incomplete. the wish asks for one nano pr, apart from #753 and #755
- **evidence:** a run of the phone integration scope met 20 failures. 1 was this fix's own intended snapshot drift (re-snapped). the other 19 sit in suites this fix does not touch: `.husky/check.timestamps`, `getTimestampFound`, `cliOfRepoSettingsHooks`, `ecowork.commit` (the half-landed gate), `grovework` (tailnet hint text), and two keyrack suites plus a brain-call suite (absent credential / env). at 5.3, the acceptance sweep adds two more of the same kind: the radio recorder onStop cases and behaver `role.init` hook cases expect a direct hook command, while rhachet 1.54.5 binds every hook through `hooks.dispatch.sh` — fallout of the bump, in files with no diff in this pr
- **dependence:** none. the fix reads `spawnedAt` as an optional field of `clone list`, so it runs on the extant rhachet pin; the `1.54.2` in tests is a fixture
- **rework:** clean. a stage list, no code
- **confidence:** 90%. the one doubt: whether the director wants the upgrade landed first, on its own pr
- **where:** the stage step at route end
- **verdict:** —
