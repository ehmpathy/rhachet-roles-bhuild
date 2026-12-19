# F05 — the cold read is a slim in-package module, not `createRequire` into dist

- **the fork**: (a) ship the pioneer's `.cjs`, which reaches four `dist/` paths through `createRequire` · (b) a `src/contract/cli/radioTaskHeldReminder.ts` that imports only the get-path ops, compiled to dist, run by node from the hook
- **taken**: (b). inside the package the module graph is ours: a typed module the compiler checks beats a hand list of dist paths that breaks silently on a rename. it must not import the cli index, which pulls the drain and send path (the 2.3 s load the cure exists to avoid)
- **rework**: clean — mechanism only; the stdout is the same four ops
- **confidence**: 90%
- **where**: item 35
- **verdict**: —
