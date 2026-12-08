# inventory.of=fulcrums — fix-onstop-hook-tells-naught

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F1-why-not-blocks-the-stop-once | a why-not exits 2, deduped per session | clean | best-guess | 85% |
| F2-bounded-wait-on-a-live-claim | a text the daemon says this instant is the daemon's: no wait, no block of its own | clean | best-guess (revised at review) | 80% |
| F3-roster-deadline-under-the-hook-budget | the roster read gives up at ~20s inside the 30s hook | clean | best-guess | 90% |
| F4-stale-clone-by-spawnedat-vs-bundle-mtime | stale = clone `spawnedAt` before the tree bundle's mtime | clean | best-guess | 70% |
| F5-guessed-seat-shows-no-words | a seat the hook cannot name gets counts and senders, never words | clean | best-guess | 85% |
| F6-no-serial-claude-blocked-once-per-session | a claude with no serial (human or seat) in a busy tree is blocked once per session, one render for both | clean | best-guess | 70% |
| F7-spawnedat-shape-read-from-pinned-source | `spawnedAt` is proven on a stand-in roster and read from the pinned rhachet source, not a live enrolled clone | clean | ruled at 5.3 (resolved: a captured real roster, `[case5]`) | 95% |
| F8-timestamp-gate-follows-the-practice-not-the-brief | the practice stays at 0.50.0, so the gate keeps its `.eco/*` exemption; the upstream gap caught as a reseed dream | clean | ruled at 5.3 (reversed: 0.51.1 reds ecowork `[case46]`) | 95% |
| F9-unreadable-payload-names-once-never-silent | a Stop payload the hook can not read is a first stop keyed on `payload-unreadable`, never a silent one | clean | best-guess (two reviewers opposed) | 80% |
| F10-a-landed-say-is-proven-below-the-dispatcher | a say that lands is proven by its parts (claim decision, settle, parse) and byhand, never staged live through the hook | clean | best-guess (raised at 5.3 review) | 85% |
| F11-told-header-keeps-was-queued | the told header keeps `was/were queued for you`; the vision and records are amended to it, never the code reverted to the blocklisted word | clean | best-guess (raised at 5.3 review, r12) | 90% |
| F12-why-not-render-follows-the-approved-gallery | the why-not block keeps the approved gallery shape: `<your seat>`, the fault headline, the lone-seat cure, `you:` depth by ownership | clean | best-guess (raised at 5.3 review, r11; extended at i004) | 85% |
| F13-edge-proofs-stay-at-their-grain | the `exit 124` budget kill and empty stdin are proven at their own grain, never staged through the dispatcher | clean | best-guess (raised at 5.3 review, r10) | 85% |
