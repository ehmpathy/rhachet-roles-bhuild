# F02 — an ownerless held push is kept, `ownerSeat: null`, not refused

- **the fork**: (a) refuse a held push with no seat env, exit 2, no record — the nheuron `[case4]` · (b) keep the record, `ownerSeat: null`, read as `none recorded`
- **taken**: (b). the owner chain (`ROUTE_OWNER_SEAT` → `ROUTEWORK_SEAT` → `RHACHET_CLONE_SERIAL`) is set only inside a clone seat. upstream, a human who runs `rhx radio.task.push` at a terminal sets none, so (a) would refuse every human push — and a refused push is the lost task the queue exists to prevent. the stop reminder already handles `none recorded` (legacy records)
- **rework**: clean — one guard added back in `asRecordStamped`
- **confidence**: 70% — the commander may want an ownerless hold to be impossible for clones; a middle path (refuse only when `RHACHET_CLONE_SERIAL` is set but unparsable) is open
- **where**: item 34
- **behavior change vs the nheuron suite**: `[case4]` inverts. named in the pr body
- **verdict**: —
