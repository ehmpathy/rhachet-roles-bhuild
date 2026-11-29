# F01 — `heldAt` lives in an ignored sidecar, not the tracked record

- **the fork**: (a) `heldAt` on the record json, as the nheuron patch does · (b) `heldAt` in `.radio/.held/<key>.json`, a self-ignored dir · (c) no `heldAt`; age from file mtime alone
- **taken**: (b). (a) halts the commit gate: `.husky/check.timestamps.sh:31,67` matches any T-clock in a staged non-`.ts/.sh` file, and `rule.forbid.timestamps-in-tracked-files` names it a blocker. (c) restarts the age on every re-push and amend, which breaks the pioneer's "age from the first hold" clamp (`[case3]`). (b) is a home the rule names ("a lock or cache envelope under a dir that ignores itself"), and `genRadioLockDirIgnore` already paves it
- **scope note**: this repo ignores `.radio` (`.gitignore:10`), so here (a) would pass the gate. a consumer that tracks `.radio/` — the case the rule's fix steps assume — would not. the package designs for the tracked case
- **rework**: clean — one read and one write site move; the record shape is unchanged either way
- **confidence**: 85% — low only because the sidecar does not travel to another worktree; the mtime fallback covers that, late never early
- **where**: item 34; read by item 35
- **behavior change vs the nheuron suite**: `[case1]` asserts `record.heldAt`; the port asserts the sidecar. named in the pr body
- **verdict**: —
