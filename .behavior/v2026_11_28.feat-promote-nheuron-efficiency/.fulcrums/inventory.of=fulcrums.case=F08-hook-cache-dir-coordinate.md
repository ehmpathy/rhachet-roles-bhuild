# F08 — the Stop hook's kept verdict lives at `hook=stop.radio-held-reminder/`

- **the fork**: the dispatcher's cache root (`.agent/.cache/repo=bhuild/role=dispatcher/`) names each consumer's dir by a coordinate, `skill=phone.daemon`, `skill=phone.contacts`. the hook is no skill, so `skill=` would lie. options: (a) a bare `radio-held-reminder/`, as the pioneer had · (b) `hook=stop.radio-held-reminder/` · (c) `init=claude.hooks.stop.radio-held-reminder/`, after rhachet's `💪 init role …/init=claude.hooks/<name>` banner
- **taken**: (b). a coordinate, like its peers (`rule.forbid.itemization-without-coordinates`); the key `hook` is the registry key the role's own `mech.yml` uses for this tool, and the value is the hook's file stem
- **cost**: a kept verdict from a pioneer run, at the bare path, is never read again; it costs one cold read and is never staged (the root ignores itself)
- **rework**: clean — two lines (the hook's `cdir`, the suite's `CACHE_ROOT`)
- **confidence**: 80% — `hook=` is a key no other cache dir uses yet; (c) would match rhachet's banner word if rhachet ever names cache dirs itself
- **where**: item 35
- **verdict**: —
