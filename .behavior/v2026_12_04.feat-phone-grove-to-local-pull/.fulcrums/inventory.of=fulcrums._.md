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
| F12 | three round-2 nitpicks (route by reason, mixed-grove set output, case15 snapshot) stay as built | clean | best-guessed | 75% |
| F13 | the pull scale hazards of two level-3 reviewers are follow-ups; the per-tree marker is fixed now | clean | best-guessed | 70% |
| F14 | a central exchange, one stream per grove, replaces the 15s poll | dirty | ruled for by the commander | 80% |
| F15 | build on the unshipped rhachet socks, via a pnpm patch until they ship | clean | ruled for by the commander | 65% |
| F16 | the forest decides which tethers are open, read via `git.grove.list --json` | clean | ruled for by the wisher | 90% |
| F17 | the user-faced words say spooled, reached, taken; never pull | clean | best-guessed | 80% |
| F18 | the shape and life of `PhoneTextReceipt` | clean | best-guessed | 75% |
| F19 | the sock hand-off lands last, behind its seam, since the socks branch left github | clean | best-guessed | 70% |
| F20 | the receipt words the gallery does not draw: a REFUSED receipt in get and del, and a withdraw that finds neither file | clean | best-guessed | 75% |
| F21 | the laptop ships the grove reader down the tether, so the grove needs node alone | clean | best-guessed | 80% |
| F22 | the exchange tethers every grove the list names (`--no-probe`), not only the ones probed `live`; the dial is the probe | clean | best-guessed | 80% |
| F23 | `phone.daemon set` pokes a live exchange's reconcile with SIGHUP to the pid its lock names | clean | best-guessed | 75% |
| F24 | no exchange starts where the forest names no grove to tether; a live one is still signalled | clean | best-guessed | 80% |
| F25 | the wake asks for the reconcile; the prune does not, since it kills processes and leaves the forest as it was | clean | best-guessed | 85% |
| F26 | the sock hand-off waits for rhachet to ship socks; the seam keeps the proven inbox findsert, since a patch with no production bind would fail every live text | clean | best-guessed | 80% |
| F27 | the `.puller` marker and its dao verbs keep their v1 name until the wisher picks one; the headers no longer name the poll | clean | best-guessed | 75% |
| F28 | the exchange spawns with `cwd` = its own dir, never the worktree that started it, since it serves every tree and outlives each | clean | reversed: conceded, cwd is process.cwd() (repo-rules blocker.1, round 2) | 85% |
| F29 | the uncommitted `.husky/check.lockfile.sh` edit is not this pr's; its failhide is left to its owner | clean | disputed (mech-failhides blocker.1) | 90% |
| F30 | the exchange's three loops absorb a fault into a named log line and a redial, never a throw, since a throw ends the laptop's only inbound phone | clean | disputed (mech-failhides nitpick.3) | 80% |
| F31 | the exchange's log lines stay inline templates, one per event, beside the one extracted line that has a tally | clean | reversed: one `asPhoneExchangeLogLine` owns every line, snapped (ergo-friction-hazards blocker.4, round 2) | 70% |
| F32 | the case15 journey is asserted by its stable phrases; its rendered lines are snapped at the render grain | clean | reversed: case15 snaps its masked journey (round 2) | 65% |
| F33 | the live grove → laptop proof belongs to stone 5.3, gated on the push credential, not to stone 5.1 | clean | disputed (behavior-intent-coverage blocker.1) | 80% |
| F34 | the withdraw's check-then-delete gap waits for a rename claim, in its own change (dream caught) | clean | reversed: the reader claims by rename, the unlink decides (enroll-impl-arch-defects blocker.1, level 3) | 75% |
| F35 | the withdraw keeps two cross-grove checks, by grove then by record, not one route enum, since a text whose reason was mirrored over still owes its receipt read | clean | disputed (mech-decode-friction nitpick.9) | 80% |
| F36 | a text's route stays read off its reason until a route field lands, in its own change (dream caught) | clean | disputed (enroll-impl-arch-defects blocker.2; round 3 nitpick.1) | 80% |
| F37 | a lost mirror heals in a mirror-outbox change for every mirror path, not in the tether (dream caught) | clean | disputed (enroll-impl-arch-defects blocker.3) | 75% |
| F38 | E5, a lost ack that still says once, is proven at the integration grain, not in acceptance | clean | reversed: case15 [t2] freezes the exchange, and a real lost ack still says once (enroll-impl-behavior-intent blocker.4, round 2) | 75% |
| F39 | `phone.daemon get` shows the exchange DOWN; its restart after a reboot waits for a keep (dream caught) | clean | disputed (enroll-impl-behavior-intent blocker.2) | 75% |
| F40 | the five tether decomposition items land in a refactor of their own (dream caught) | clean | disputed (enroll-impl-arch-defects nitpicks 1–5; round 3 nitpicks 1 and 5) | 85% |
| F41 | `asPhoneTextSpoolGrove` keeps its tolerant parse, not the record parser that throws | clean | disputed (enroll-impl-arch-defects nitpick.8) | 80% |
| F42 | E31 (`exchange did not surface`) and E33 (`no exchange told`) stay proven at the render and wake-skill grains, not in the phone acceptance suite | clean | disputed (enroll-impl-behavior-intent blocker.6) | 80% |
| F43 | a take does not check an entry's `from` grove against the tether it came down | clean | disputed (enroll-impl-arch-defects nitpick.1) | 80% |
| F44 | the exchange's heartbeat reads `PHONE_EXCHANGE_HEARTBEAT_MS`, refused at `set` when not a whole ms; the sender's quiet bound stays on the default | clean | best-guessed | 80% |
| F45 | the stop-path twin and the daemon lock's field name wait for the decomposition refactor, since the rename owes a dual read (dream item 7) | dirty | disputed (enroll-impl-arch-defects nitpick.3, round 3) | 80% |
| F46 | a laptop the grove's forest names is pushed to, even while its tether is live; the forest record wins | clean | disputed (enroll-impl-behavior-intent nitpick.2, round 3) | 75% |
| F47 | a refusal's mirror stays before its ack, so a slow mirror delays the entries behind it, bounded by the ssh call timeout | clean | disputed (enroll-impl-arch-defects nitpick.4, round 3) | 75% |
| F48 | the branch rebases onto main at review, not mid-verification; each outside failure is proven cured by main or a credential | clean | best-guessed | 80% |