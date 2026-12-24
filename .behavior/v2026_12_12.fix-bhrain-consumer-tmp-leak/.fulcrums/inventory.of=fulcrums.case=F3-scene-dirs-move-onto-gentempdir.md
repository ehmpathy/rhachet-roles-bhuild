# F3 — the journey scene dirs move onto genTempDir in the same pr

## .the fork

each journey suite also makes a scene via `genTestGitRepo` (`fs.mkdtempSync(os.tmpdir())`), whose `cleanup` is a no-op (`blackbox/.test/infra/genTestGitRepo.ts:50`). the scene's `node_modules` is a symlink, so the scene is small, but it leaks the same way.

- **A** — move `genConsumerRepoWithBhrain` onto `genTempDir`, so the scene is reclaimed with the run
- **B** — leave it; the wish names only `bhrain-consumer.*`

## .taken — A

- same file, same mechanism, one call swap; the wish's intent is "the suite leaves no residue", and a second leak beside the fix would be found next
- safe + clean by `rule.always.fix-forward-under-scouts-honor`, provided no snapshot pins the scene path

## .rework — clean

- one call site

## .confidence — 70%, why low

- the scene size is unmeasured (no paved read of `/tmp` from here)
- `genTempDir({ git: true })` commits `began`, where `genTestGitRepo` commits a README as `initial`; a snapshot or a stone may lean on that history
- if either bites at execution, fall back to B and catch a dream

## .where

- `blackbox/role=behaver/.test/skill.init.behavior.guards.journey.ts:423-445`

## .verdict

(open)
