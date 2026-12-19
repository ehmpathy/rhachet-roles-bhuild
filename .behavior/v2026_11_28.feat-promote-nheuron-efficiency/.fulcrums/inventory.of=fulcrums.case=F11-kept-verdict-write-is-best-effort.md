# F11 — the Stop hook's kept-verdict write stays best-effort, its stderr suppressed

- **the fork**: the cache write and the cache root's self-ignore findsert route stderr to `/dev/null` (r2.nitpick.3). options: (a) surface a failed write on stderr · (b) keep it silent: a failed write costs one cold node read on the next stop
- **taken**: (b). the cache is an optimization of a read that is correct without it. the verdict the hook prints comes from the node read, never from the write; a failed write changes no output, no exit code, no record. a stderr line on a Stop hook reaches the brain on every stop, so a noisy cache fault would cost more than the cold read it reports
- **guard**: each write is tmp-then-`mv`, so a failed write leaves the prior kept verdict or none, never a torn one; the self-ignore uses `set -C`, so a race cannot clobber it
- **rework**: clean — drop the `2> /dev/null` on the write block
- **confidence**: 85% — the rule's own allowlist clause names "handles carefully"; a cold read is the careful handle
- **where**: item 35, `stop.radio-held-reminder.sh`
- **verdict**: —
