# F10 — the help names the supervisor's verbs by literal

- **the fork:** (a) name `git.crew.reboot` / `git.crew.boot --resume` as literals in the help, and
  pin them in the acceptance test · (b) move them to a shared constant, and add a check that the
  skills exist (their `--help` exits 0)
- **taken:** (a)
- **why:** the supervisor role is not linked in this repo's test environment, so an existence check
  fails on every run: it would test this repo's enrollment, never the contract. a shared constant
  read by both the help and the test proves only that the test reads its own source, which a
  rename also passes. the snapshot already makes any edit to the help a visible diff
- **what would earn (b):** the supervisor role in this repo's ci enrollment, or a published
  contract of its verbs to test against
- **rework:** clean — one constant, one import
- **confidence:** 80%
- **where:** `src/contract/cli/phoneText.ts` HELP_TEXT; `blackbox/role=dispatcher/skill.phone.acceptance.test.ts`
- **verdict:** best-guessed
