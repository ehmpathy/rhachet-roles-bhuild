# F04 — #746 and #747 are related, not closed

- **the fork**: close #746 and/or #747 from this pr, or name them as related
- **taken**: related. #747 asks the `allow` verbs to drain the queue; item 35 blocks a stale stop, it never drains. #746 asks that a hook line written by 0.24.0 survive the upgrade; item 35's new line is a path, which survives an export rename, but the 0.24.0 lines already written still call `m.cli.radioTaskHeld`
- **rework**: clean — a line in the pr body
- **confidence**: 85%
- **where**: pr body
- **verdict**: —
