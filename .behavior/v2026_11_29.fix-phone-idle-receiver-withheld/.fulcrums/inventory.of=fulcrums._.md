# fulcrums — fix-phone-idle-receiver-withheld

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F1-stalled-is-a-status | a stalled text is QUEUED with a `stalled` mark, not a sixth status | clean | best-guessed (flipped from a sixth status at review) | 85% |
| F2-bound-is-ten-minutes-by-mtime | the bound is 10 min of any withheld kind, read off a `.withheld` sidecar's mtime | clean | best-guessed (flipped from the `in` copy's mtime at review) | 70% |
| F3-bound-covers-every-withheld-reason | the bound applies to all three withheld reasons | clean | best-guessed | 70% |
| F4-install-time-is-package-dir-mtime | "tree's rhachet installed at" = mtime of its resolved package dir | clean | best-guessed | 65% |
| F5-cure-is-teardown-and-reenroll | the cure names a teardown + re-enroll; no respawn verb exists | clean | best-guessed | 80% |
| F6-trail-reads-stalled-behind | texts behind a STALLED head read STALLED too | clean | best-guessed | 85% |
| F7-escalation-says-a-notice | escalation says one notice into the sender's pane, per stalled head | clean | best-guessed | 80% |
| F8-toolchain-upgrade-stays-out-of-the-pr | the partial declapract upgrade in this worktree stays unstaged, out of the pr | clean | best-guessed | 90% |
| F9-notice-render-departs-from-vision-s2 | the stall notice reads "is STALLED", "once the peer clears", reason as child lines — three departures from §2 | clean | best-guessed | 85% |
| F10-host-names-the-seat-process-not-the-grove | "host" in the stall reason names the seat's host process, the wish's word, not a grove | clean | best-guessed (disputes r001 nitpick.1) | 80% |
| F11-withheld-clock-verb-is-set | the withheld clock converges both ways, so its verb is `set`, not `gen` | clean | flipped to `gen` (the flap fix: the clock is no longer removed by a say) | 85% |
| F12-delivery-head-is-a-named-shape | `PhoneDeliveryHead` stays a named shape: three procedures read it | clean | best-guessed (disputes r007 nitpick.2) | 75% |
| F13-spawnedAt-proof-is-the-schema-not-a-live-roster | `spawnedAt` is proven by schema + fixture; a ci roster is empty | clean | flipped at 5.3: the real rhachet now lists a seeded roster with `spawnedAt` (sdk case7) | 95% |
| F14-notice-is-a-push-hint-the-thread-is-the-truth | the stall notice is said once per edge; a miss is logged, the thread reads STALLED | clean | best-guessed (disputes r010 blocker.2) | 75% |
| F15-a-dead-or-deaf-peer-clears-the-stall | a dead or deaf seat clears the stall mark and keeps the clock; its own reason names it | clean | best-guessed (disputes r010 i004 nitpick.3; clock kept since r010 i005 blocker.1) | 85% |
| F16-clock-stays-a-sidecar-not-a-record-field | the withheld clock stays a sidecar mtime, no `withheldSince` in the record | clean | best-guessed (disputes r011 blocker.3) | 75% |
| F17-daemon-refactors-ride-a-later-pr | install memo, claim wrapper, install communicator ride a later pr | dirty | best-guessed (disputes r011 i004 nitpicks 1, 3, 4; r011 i005 nitpicks 4, 6) | 80% |
| F18-settled-stall-guard-at-the-one-write-path | a settled text with a stall mark is refused at the dao's one write path, not by a typed union | clean | best-guessed (disputes r011 i005 blocker.2) | 75% |
| F19-a-stall-reads-its-bound-not-its-age | a stall reads `withheld 10m+`, not its live age | clean | best-guessed (disputes r010 i005 item 2) | 70% |
| F20-one-cli-journey-per-shape-causes-at-render-grain | one cli journey proves the shape; each cause and view at render and tick grain | clean | best-guessed (disputes r010 i005 items 4, 7; 5.3 r002 nitpick.1); the `del` journey was added at 5.3 (acceptance case16) | 75% |
| F21-live-say-and-real-ssh-stay-out-of-hermetic-suites | a live say and a real ssh to a second grove stay out of the hermetic suites; each new key is proven on the real far side | clean | best-guessed (disputes 5.3 r003 blocker.2; blocker.1 fixed by acceptance case14 [t1], bar the ssh hop) | 75% |
| F22-withheld-reason-verb-reads-as | the dirty-box reason reads `reads as typed text`; the prior verb is a repo-forbidden term this pr would carry into every new stall string | clean | best-guessed (disputes 5.3 r012 blocker.1) | 80% |
| F23-thread-node-body-stays-last | a STALLED node's body stays its last child, below the suspect, check, and cure, as every node lists its body last | clean | best-guessed (disputes 5.3 r011 i004 nitpick.1) | 70% |
