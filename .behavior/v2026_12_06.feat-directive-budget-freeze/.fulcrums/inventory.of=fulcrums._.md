# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| [F1-crews-bound-counts-brains](./inventory.of=fulcrums.case=F1-crews-bound-counts-brains.md) | `directive.budget.crews` counts live brains | clean | upheld by the wisher | 80% |
| [F2-stow-and-resume-not-freeze](./inventory.of=fulcrums.case=F2-stow-and-resume-not-freeze.md) | the verb is `stow`, its inverse `crew.resume` | clean | upheld by the wisher | 75% |
| [F3-shields-read-grove-side](./inventory.of=fulcrums.case=F3-shields-read-grove-side.md) | the timer reads shields on the grove, stale = unreadable | clean | best-guessed | 65% |
| [F4-budget-declared-per-grove](./inventory.of=fulcrums.case=F4-budget-declared-per-grove.md) | a budget is declared on the grove it bounds | clean | upheld by the wisher | 70% |
| [F5-crew-directive-via-why](./inventory.of=fulcrums.case=F5-crew-directive-via-why.md) | `--why <directive>` on sprout keys a crew to its directive | clean | upheld by the wisher | 75% |
| [F6-turn-in-flight-by-transcript-mtime](./inventory.of=fulcrums.case=F6-turn-in-flight-by-transcript-mtime.md) | turn in flight = claude's own `sessions/<pid>.json` reads `status: busy` | clean | answered by evidence | 70% |
| [F7-undeclared-directive-falls-to-org](./inventory.of=fulcrums.case=F7-undeclared-directive-falls-to-org.md) | a directive with no declared `crews` falls to its org's directiveless budget | clean | upheld by the wisher | 80% |
| [F8-urgent-flag-apart-from-fire](./inventory.of=fulcrums.case=F8-urgent-flag-apart-from-fire.md) | ⚡ urgent is derived (urg 1h, not done); 🔥 is an open `init.fire` route bind | clean | overturned by the wisher | — |
| [F9-one-sweep-lock-per-grove](./inventory.of=fulcrums.case=F9-one-sweep-lock-per-grove.md) | one lock per grove, taken by stow and resume; an overlapped tick skips | clean | upheld by the wisher | 85% |
| [F10-kept-ducts-keep-their-brains](./inventory.of=fulcrums.case=F10-kept-ducts-keep-their-brains.md) | a remote crew's foreman and reviewer are never chosen; a local crew's go with its last live seat | clean | best-guessed | 65% |
| [F11-fire-bind-read-only](./inventory.of=fulcrums.case=F11-fire-bind-read-only.md) | 🔥 is a fire episode the fire route opens via `--fire-route`; no `init.fire` route ships here | clean | best-guessed | 60% |
| [F12-shields-reach-a-crew](./inventory.of=fulcrums.case=F12-shields-reach-a-crew.md) | each crew resolves to its own entry via `ref_tree`; 👀 ⚡ 🔥 all read on that entry | clean | best-guessed | 75% |
| [F13-budget-records-beside-the-grove](./inventory.of=fulcrums.case=F13-budget-records-beside-the-grove.md) | a budget is one file per target under `~/.directivework/budgets/`, read on the grove it runs on; no `--grove` | clean | best-guessed | 70% |
| [F14-verbs-ship-under-git-crew](./inventory.of=fulcrums.case=F14-verbs-ship-under-git-crew.md) | the new supervisor verbs ship as `git.crew.*`, not `crew.*` | clean | best-guessed | 85% |
| [F15-resume-applies-by-default](./inventory.of=fulcrums.case=F15-resume-applies-by-default.md) | a bare `crew.resume` applies; `--mode plan` reads | clean | best-guessed | 70% |
| [F16-unread-transcript-leans-live](./inventory.of=fulcrums.case=F16-unread-transcript-leans-live.md) | a brain whose transcript cannot be read counts as idle for zero seconds, so it is chosen last | clean | best-guessed | 80% |
| [F17-grove-line-names-a-named-grove-only](./inventory.of=fulcrums.case=F17-grove-line-names-a-named-grove-only.md) | a render prints `grove:` only for a named grove, never `local` | clean | best-guessed | 85% |
| [F18-husky-timestamp-gate-is-not-this-work](./inventory.of=fulcrums.case=F18-husky-timestamp-gate-is-not-this-work.md) | the uncommitted `.husky/` upgrade is left as found | clean | best-guessed | 70% |
| [F19-one-tmux-server-per-grove-for-now](./inventory.of=fulcrums.case=F19-one-tmux-server-per-grove-for-now.md) | one tmux server per org, settled by the wisher; built in the follow-up tree `feat/per-org-duct-sockets` | dirty | ruled by the wisher | 70% |
| [F20-shield-freshness-and-recorded-actor-deferred](./inventory.of=fulcrums.case=F20-shield-freshness-and-recorded-actor-deferred.md) | a shield read that is stale or of unknown age stows no one; built here, red then green | clean | ruled by the wisher | 80% |
| [F21-nitpicks-answered-by-reasoned-refusal](./inventory.of=fulcrums.case=F21-nitpicks-answered-by-reasoned-refusal.md) | twelve nitpicks of rounds i001 and i002 are refused with a reason in the `.taken` | clean | best-guessed | 70% |
| [F22-unrecorded-crews-bill-no-bound](./inventory.of=fulcrums.case=F22-unrecorded-crews-bill-no-bound.md) | a crew with no directive record bills no bound until a human records it | clean | best-guessed | 65% |
| [F24-live-grove-live-claude-and-acceptance-are-out-of-bound](./inventory.of=fulcrums.case=F24-live-grove-live-claude-and-acceptance-are-out-of-bound.md) | a live grove, a live claude, and acceptance runs are out of this round's bound | clean | best-guessed | 60% |
| [F25-shield-refusals-follow-the-db-dialect](./inventory.of=fulcrums.case=F25-shield-refusals-follow-the-db-dialect.md) | shield refusals follow the db layer's shared dialect | clean | best-guessed | 70% |
| [F26-supervisor-artifact-is-a-tree-for-now](./inventory.of=fulcrums.case=F26-supervisor-artifact-is-a-tree-for-now.md) | the supervisor's artifact is the goggles 🥽, as its persona declares | clean | upheld by the wisher | 85% |