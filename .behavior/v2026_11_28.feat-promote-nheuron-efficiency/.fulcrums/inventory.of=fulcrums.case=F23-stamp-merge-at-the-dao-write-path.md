# F23 — the stamp merge sits at the dao's one write path, and reads the prior strictly

- **the fork**: `upsert` reads the prior record for the key, then keeps `ownerSeat`, `awaitingHuman`, and `askRef` across the write (r11.blocker.4 location, r7.nitpick.2, i003). options: (a) stamp in the push operation, and read the prior leniently so a corrupt file is overwritten · (b) merge in the dao's one write path, and read the prior strictly
- **taken**: (b). every writer (push, drain settle, drop, clock shed, amend) reaches disk through `upsert`; a merge there is the one place no writer can skip (`rule.forbid.scattered-invariant-guards`). in (a) each of five callers must copy the stamp through, and the next writer that forgets it drops the owner with no error. the strict prior read fails loud on a corrupt same-key file, as the drain and get already do: a corrupt record is a defect to see, and a lenient read would silently overwrite it and its stamp
- **rework**: clean — one function moves, no disk change
- **confidence**: 75%
- **where**: item 34, `daoRadioTaskRecord/index.ts`
- **verdict**: —
