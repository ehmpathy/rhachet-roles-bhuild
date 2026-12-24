# F6 — the three suites that stay red in the acceptance run are environmental, not caused here

## .the fork

the full acceptance run (650 passed, 29 failed) showed failures in three groups beyond the two snapshot suites this change broke and fixed:

- **A** — judge them environmental, and say so in the pr, with the evidence in hand
- **B** — prove each against a baseline checkout of `main` before the pr
- **C** — chase and repair each in this pr

## .taken — A

- `skill.radio.task.push.via-gh-issues`: the output says `github auth via keyrack failed: EHMPATH_BEAVER_GITHUB_TOKEN (status: absent)`; a token the host lacks, no temp dir involved
- `skill.radio.task.recorder` and `role.init`: both say a hook is absent from the consumer's `.claude/settings.of.repo.json`; a roles-init result, and no path through a temp dir
- none of the three reads a dir this change moved, and each failed before it reached one

## .rework — clean

- no file here depends on the call; if a baseline run shows the change caused one, that suite gets its own fix

## .confidence — 80%, why low

- a revert-run is on record: with the globalSetup and globalTeardown lines removed from the config, the same three suites fail with the same 24 failures, so the hooks do not cause them
- no baseline run on `main` backs the claim, so a cause in the dependency bump is not ruled out
- the recorder and `role.init` failures could trace to the stub roles in the boot drift

## .where

- the pr body, under the verification notes

## .verdict

(open)
