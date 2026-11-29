# F13 — the dao's fs faults wrap via `withRecordMalfunction`, not `MalfunctionError.wrap`

- **the fork**: `rule.prefer.helpful-error-wrap` prefers the library wrap (r2.nitpick.6). options: (a) `MalfunctionError.wrap` · (b) the dao's extant `withRecordMalfunction`, which `get.writtenAt` now uses too
- **taken**: (b). helpful-errors prints metadata as a raw json block, and passes a cross-realm fs error through raw; the dao's wrap puts `where` / `why` / `fix` in a treestruct message instead. the reviewer itself graded it a justified deviation
- **rework**: clean — once the library can suppress the metadata block, the wrap swaps in one place
- **confidence**: 90%
- **where**: `daoRadioTaskRecord/index.ts`
- **verdict**: —
