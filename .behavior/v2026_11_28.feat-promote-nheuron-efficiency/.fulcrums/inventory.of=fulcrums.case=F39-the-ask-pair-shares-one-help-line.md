# F39 — the ask pair shares one help line

- **the fork**: the 5.3 snapshot-blemishes lane (i004, nitpick 4) read the `--awaiting-human <who> --ask <ref>` option line as two flags crammed together, with a dangle `both or neither;`
- **taken**: the pair stays on one line. the two flags are one contract: `set` refuses either alone (the half-ask refusal). a line per flag would read as two separate options a seat may pass one of. the `;` ends the first clause, and its continuation sits on the next line at the aligned column: `a record past the 30m stop bound with both on file lets the stop pass`
- **rework**: clean. a split into two option lines is a help-text edit and a snap update
- **confidence**: 80%. the reviewer's read is a fair taste call; the pair form names the rule the parser enforces
- **where**: `src/contract/cli/radioTaskQueue.ts` `HELP_TEXT`
- **verdict**: open for council
