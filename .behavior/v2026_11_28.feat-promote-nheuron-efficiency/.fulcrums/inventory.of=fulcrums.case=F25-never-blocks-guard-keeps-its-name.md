# F25 — the never-blocks guard keeps its name, and the stock get keeps its contract

- **the fork**: the reminder wraps its cold read in `withStopHookNeverBlocks`, which means "a fault never blocks"; the verdict itself exits 2 by design. the stock `get --when hook.onStop` still prints the same line and never exits 2 (r11.blocker.6, i003). options: (a) rename the guard to a fault policy (`withFaultsExitOne`) and deprecate or delegate the stock get · (b) keep the name and both entrypoints, with the scope said in each header
- **taken**: (b). the rename ripples to every stock caller of the guard, and the stock get is a published contract (`never exits 2`) other repos' hooks may still call; to change it is a release-boundary act outside this pr. the cold read's header says the split (`exit 2 = a block; exit 1 = a fault, never 2`), and the stock get's header names the reminder as the Stop hook now. a dream carries the rename
- **rework**: clean in code; the stock contract change is a release note
- **confidence**: 80%
- **where**: item 35, `radioTaskHeldReminder.ts`, `withStopHookNeverBlocks.ts`, `radioTaskQueue.ts`
- **verdict**: —
