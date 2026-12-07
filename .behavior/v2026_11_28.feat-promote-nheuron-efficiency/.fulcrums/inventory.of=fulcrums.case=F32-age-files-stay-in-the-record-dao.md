# F32 — the age files stay inside the record dao

- **the fork**: `daoRadioTaskRecord/index.ts` owns the record files, the age files beside them, and the owner stamp (r11.blocker.3, i005). options: (a) a second dao `daoRadioTaskRecordAge` for the age files, the owner read moved to a pure transformer, the record `upsert` composes both · (b) keep one dao: the age file is a part of the record's storage, written in the same `upsert`
- **taken**: (b). the age file exists only beside a record, only while it is queued, and its write turns on the prior record the same `upsert` reads (F23, and the age seed from the prior file mtime, r11.blocker.1 i005). a second dao would split one write path across two modules, and a caller could write one without the other. the readers already reach only the two accessors they need (`get.heldAt`, `get.writtenAt`), so the reminder imports no internals of the record storage. the owner read is a pure function inside the dao file; it moves out cleanly the day a second caller needs it
- **rework**: clean — a file move and one import per caller; no behavior changes
- **confidence**: 70%
- **where**: item 34, `daoRadioTaskRecord/index.ts`
- **verdict**: —
