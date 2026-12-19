# F12 — an absent build is a `✋ ConstraintError`, exit 2

- **the fork**: when `dist` is absent the Stop hook cannot read the queue (r2.nitpick.5). options: (a) `💥 MalfunctionError`, exit 1 — a Stop hook's exit 1 lets the stop pass silently, so a stale record passes unread · (b) `✋ ConstraintError`, exit 2 — the stop waits, and stderr names `pnpm install`
- **taken**: (b), as the vision's gallery specifies. the fix is a caller act on the host (install deps), which is what `ConstraintError` names; and a stop hook that cannot read the queue must not wave a stale record through
- **cost**: every stop waits until deps install; the message names the one command
- **rework**: clean — swap the header and the exit code
- **confidence**: 80%
- **where**: item 35, `stop.radio-held-reminder.sh`
- **verdict**: —
