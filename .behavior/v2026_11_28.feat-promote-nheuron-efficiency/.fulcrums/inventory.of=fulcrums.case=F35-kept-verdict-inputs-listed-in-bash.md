# F35 — the kept verdict's input list stays written in the bash front

- **the fork**: the warm path judges a kept verdict fresh by `-nt` over a list of paths the bash front names (records, their dirs, age files, meters, the module), and the cache files split their writes between bash and node (r11.blocker.2 and r11.nitpick.4, i006). options: (a) the cold read writes the exact set of paths it read beside `meta`, the warm path checks `-nt` over that set, and node writes `meta` whole · (b) keep the list in bash, pinned per layout by the hook suite
- **taken**: (b), for this pr. (a) is the better design: the list would come from the reader, so a layout change never needs a bash edit. but it moves the cache protocol across both halves, adds a read of a variable-length file to every warm stop, and must itself handle a path that appears after the read (a new record in a new route dir, which no read-set names); the bash list catches that case by its globs today. the two drifts the review found (dot-named route dirs, in the stop hook and the boot hook) are fixed and clamped (hook `[case21]`, boot `[case7]`, each red without its fix). (a) is caught as a dream with its shape
- **rework**: clean — the read-set file and its warm-path check are additive; bash keeps only the settled-status early exit
- **confidence**: 70%
- **where**: item 35, `stop.radio-held-reminder.sh`, `radioTaskHeldReminder.ts`
- **verdict**: —
