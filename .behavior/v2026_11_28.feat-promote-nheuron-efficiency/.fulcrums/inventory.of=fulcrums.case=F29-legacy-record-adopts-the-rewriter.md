# F29 — a legacy queued record, when rewritten, is stamped with the rewriter's seat

- **the fork**: a record a prior version queued has no `ownerSeat`; the next rewrite through `upsert` stamps the seat env of the process that writes it (r11.blocker.5, i004). options: (a) carry `ownerSeat` forward as null on adoption · (b) stamp the rewriter as owner, once
- **taken**: (b). the rewriter is the seat that acted on the record, so it is the best answer to "whose is this" the worktree has; null is left for a write with no seat env (a human at a terminal), and the stop line prints `owner none recorded` for it. ownership never gates the block (F19), so the stamp only tells a seat whom to ask, never what it may do
- **rework**: clean — one branch in `asRecordStamped`
- **confidence**: 75%
- **where**: item 34, `daoRadioTaskRecord/index.ts`
- **verdict**: —
