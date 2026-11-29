# F16 — the boot price suite asserts wall and the start count, not child cpu

- **the fork**: the vision prices cpu too (r8.nitpick.1). options: (a) wrap each run in `bash -c '…; times'` and parse the cpu · (b) assert the start count (`[case1]`: an unbound start runs no node and no git) plus the wall median
- **taken**: (b). the cpu the vision priced is the cost of a node start; `[case1]` proves zero starts, which bounds that cpu at zero more exactly than a cpu percentile could. a `times` wrap would add a line to the hook's stderr, which breaks the byte-for-byte stderr compare every other case rests on. a cpu regression in the bound-branch node path is the node read's own cost, unchanged by this pr
- **rework**: clean — add a separate cpu case with its own `times` wrap
- **confidence**: 80%
- **where**: item 32, `sessionstart.boot-behavior.integration.test.ts`
- **verdict**: —
