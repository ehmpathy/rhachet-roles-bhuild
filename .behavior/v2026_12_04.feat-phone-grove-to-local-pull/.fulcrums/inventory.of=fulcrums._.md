# fulcrums — feat-phone-grove-to-local-pull

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F01 | research read via WebFetch, since the bhrowser could not start on this grove | clean | best-guessed | 85% |
| F02 | the grove spools a pull-bound text at grove level, partitioned by grove and tree, beside the sender's `out` copy | clean | best-guessed | 85% |
| F03 | the laptop's tree daemon pulls every 15s, and stays awake while its forest names a grove | clean | best-guessed | 70% |
| F04 | a send to a grove with no registry record is spooled only if that grove has pulled here before; else refused, with the fix named | clean | best-guessed | 75% |
| F05 | the laptop → grove push fault (text 37996409): three causes fit (ssh auth, a public-dns route, a receiver tree with no `rhachet-roles-bhuild/cli`); repair made cause-agnostic; poc step 1 discriminates. cause 3 refuted (shepherd tree on 0.26.0) | clean | best-guessed | 60% |
| F06 | build the pull while the director's poc read is still awaited: every poc failure is a config fix, not a design change | clean | best-guessed | 85% |
| F07 | a withdraw after the pull is refused `was already pulled by <grove>`, not the vision's `was already DELIVERED` | clean | best-guessed | 85% |
| F08 | the shared ssh socket sits in `~/.ssh`, not the phone's own dir as the vision drew it | clean | best-guessed | 90% |
| F09 | a grove's tree daemon also pulls its peer groves every 15s and never rests, as F03 drew it with no laptop/grove split | clean | best-guessed, director's call | 60% |
| F10 | the daemon's log append swallows a write fault and prints it, with no fs allowlist, so a log fault never costs a text | clean | best-guessed | 80% |
| F11 | the husky and package edits already in the worktree stay out of this pr, and are flagged to the human | clean | best-guessed | 90% |
| F12 | three round-2 nitpicks (route by reason, mixed-grove set output, case15 snapshot) stay as built | clean | best-guessed | 75% || F13 | the pull scale hazards of two level-3 reviewers are follow-ups; the per-tree marker is fixed now | clean | best-guessed | 70% |