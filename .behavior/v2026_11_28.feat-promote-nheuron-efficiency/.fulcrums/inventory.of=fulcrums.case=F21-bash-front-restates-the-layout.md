# F21 — the bash front restates the record layout, by spec

- **the fork**: `stop.radio-held-reminder.sh` names the record glob, the settled regex, the `.held/` dir, the meter paths, and the cache root, which the ts dao and meters also own (r11.blocker.2, r11.nitpick.6 bash size, r10 subdir cwd nitpick, i003). options: (a) node writes its read-set into the kept meta and bash invalidates on that list · (b) bash restates the layout, and the hook suite pins each copy against the real dao
- **taken**: (b). the vision's warm path must answer with builtins alone, no node start — that is the whole cure for the 10 s stop cut. (a) still needs bash to find the read-set before it knows whether node must run, so it restates a layout anyway, one level out. the copies are clamped: the hook suite writes records via the real layout and asserts each invalidation (a new record, a settle, a meter change, a `.held` change). both halves read `$PWD`, the dao's own cwd, so a subdir cwd sees the same tree the dao does; a split into `*.operations.sh` adds a source hop to a hook whose budget is milliseconds
- **rework**: clean — the read-set form is additive to the meta file
- **confidence**: 80%
- **where**: item 35, `stop.radio-held-reminder.sh`
- **verdict**: —
