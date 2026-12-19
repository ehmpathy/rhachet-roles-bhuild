# F31 — the owner, age, and ask read on the stop lines and the set output, not in `get`

- **the fork**: item 34 says a queued record names its owner and ask, and its age is readable; the stock `radio.task.queue get` entries are unchanged, so under the bound only the stop line and the `set` output show them (r10.blocker.1, i005). options: (a) render `age · owner · awaits · ask` per entry in `get`, and resnap its suites · (b) show them where the vision placed them: each stop line (the wait) and block (the stale), and the `set` output
- **taken**: (b). the vision settled it: the push output stays the stock one, and the owner shows where a reader looks for it, the stop lines (`1.vision.yield.md`, the push section). every stop prints the wait line with age, owner, who, and ask, and the `set` output names the who and ask it recorded (hook `[case20][t1]`). a `get` render is a new surface on the stock command, with its own snapshots across three suites, which the vision did not ask for
- **rework**: clean — one transformer in `asRadioHeldOutput`, plus a resnap
- **confidence**: 75%
- **where**: item 34, `asRadioHeldOutput.ts` (unchanged)
- **verdict**: —
