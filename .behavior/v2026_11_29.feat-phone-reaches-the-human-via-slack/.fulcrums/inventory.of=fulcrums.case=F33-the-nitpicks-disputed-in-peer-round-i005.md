# F33 — the nitpicks disputed in peer round i005 (l3: r10, r11)

- rework: clean
- confidence: 80% — each is a shape a later round can take whole; none changes what a human sees
- status: open for the commander

## .the forks

| lane · concern | the point | taken | why |
|---|---|---|---|
| r11 · nitpick.1 (item 3) | the slack post finds its token and id by a match on key name and reach string; give the adapter a typed `prepare` step | defer | the core preflight refuses an absent key before the post, so the post's two REFUSED branches are a second line of defense, and their fix lines come from the one command builder. this round routes every reach through one builder (r11 blocker.2), which removes the drift that would make them live. a typed `prepare` reshapes the adapter contract for every app; it lands with the second adapter, when the shape has two instances to fit |
| r11 · nitpick.4 (item 6) | `runPhoneDaemon.ts` is 363 lines with seven private operations; the quiet probe reads every mailbox each tick | defer, as a dream | the loop is green under its own suite (idle, stop, gone, takeover, backoff). a split moves every one of those paths at once, for no change a seat sees. caught as `.dream/v2026_11_30.refactor.phone-daemon-loop-as-narrative.md` with the shape of the cut |

🟡 the recorded stances are off by one entry. the engine records `disputed` on nitpick.3 (item 5, bucket width, which is repaired), and `conceded` on nitpick.4 (item 6, the deferred split above). a stance is final for its given, so a human voids these via `--as rewound`, or leaves them. neither changes the tally's blocker count.

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i005.*.r010.*` and `*.r011.*`

## .verdict

open — the commander may take any entry; each rework is clean.
