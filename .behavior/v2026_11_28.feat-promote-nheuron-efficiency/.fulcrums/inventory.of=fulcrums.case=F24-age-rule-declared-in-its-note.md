# F24 — the age rule is declared in its .note and clamped, with no invariant inventory

- **the fork**: the age rule (age = first queue; a re-push or amend never restarts it) and its fail direction (a crash between the record write and the age write reads late, never early) live in the dao's `.note` and its tests (r11.blocker.5, i003). options: (a) open an `inventory.of=invariant` for this repo and itemize both · (b) keep them in the `.note`, clamped by tests
- **taken**: (b). this repo has no invariant inventory; to open one for two entries in a pr scoped to items 32–35 is a repo-wide convention change. the fail direction is clamped: hook case12 reads a record with no sidecar by its file mtime and blocks. a dream to open the inventory carries it
- **rework**: clean — the entries move, the tests cite their ids
- **confidence**: 80%
- **where**: item 34, `daoRadioTaskRecord/index.ts`
- **verdict**: —
