# F4 · stale = clone `spawnedAt` before the tree bundle's mtime

- **fork**: (a) compare `clone list`'s `spawnedAt` to the mtime of the tree's `rhachet/bin/*.bc` ·
  (b) compare rhachet versions (the clone record names none) · (c) do not detect; name only the symptom
- **taken**: (a). `spawnedAt` is in the roster json today (seen in this tree); a bundle rebuilt
  in place keeps its version, so only mtime sees it
- **bound, set at review**: any `pnpm install` rewrites the bundle, so an older `spawnedAt` proves
  only that the clone *may* run a stale bundle. the line says "may predate", and it rides only
  beside a slugless roster entry — the symptom it would explain — never alone. an absent entry
  carries no `spawnedAt`, so it gets no stale line (set at review round 3)
- **rework**: clean — one transformer; the stale line is a cause beside an unsaid line, never a gate
- **confidence**: 70% — the c29688fc tree was not read (cross-tree access is blocked); whether its
  root cause was a slugless roster entry or an absent serial is unproven. both are covered
- **where**: new transformer under `src/domain.operations/phone/self/`
