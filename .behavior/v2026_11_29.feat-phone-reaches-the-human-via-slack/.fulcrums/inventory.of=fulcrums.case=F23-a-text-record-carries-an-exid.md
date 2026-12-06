# F23 · a text record carries `exid`, written only when the far end gave one

- **fork**: an `exid` field on every record, `null` for the grove · a field written only when set · a side file per adapter text
- **taken**: `PhoneTextRecord.exid: string | null`; the dao reads an absent field as null and omits it on write when null
- **why**: a reply needs the far end's id of the text it answers (slack: `ts`), and the record is the one place a reader looks. an omit-when-null write keeps every grove record's bytes, so no extant snapshot or reader changes
- **rework**: clean: one dao read, one dao write
- **confidence**: 85%
- **where**: blueprint filediff `PhoneTextRecord.ts`, `daoPhoneMailbox`
- **verdict**: open, for the commander's blueprint review
