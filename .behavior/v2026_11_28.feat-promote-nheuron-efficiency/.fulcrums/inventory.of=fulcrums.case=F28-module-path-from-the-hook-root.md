# F28 — the hook finds its module beside its own install, and a fault in the read exits 1

- **the fork**: the bash front runs `$ROOT/node_modules/rhachet-roles-bhuild/dist/contract/cli/radioTaskHeldReminder.js`, with `$ROOT` derived from the hook's own path, and exits 2 when the file is absent; a fault inside the cold read exits 1, so the stop passes and its `💥` line is unseen (r11.blocker.2, r10.nitpick.5, i004). options: (a) let node find the module from cwd, and treat an absent module as a fault (exit 1) · (b) the path beside the hook's install; absent → exit 2 (F12); a read fault → exit 1 (vision case=11)
- **taken**: (b). rhachet links `.agent/repo=bhuild` from the installed repo's own `node_modules/rhachet-roles-bhuild`, so wherever the hook file exists, the module sits at that path unless the build is absent; a hoisted or global layout produces no `.agent` link at all. a node lookup from cwd costs a directory walk on every cold stop and can find a different copy than the one whose hook runs. a read fault exits 1 because the vision itemizes it so (case=11, clamped by hook case16): a fault must never strand every seat at its stop, and a torn age file no longer faults (r11.blocker.1, i004)
- **rework**: clean — one path line, one exit code
- **confidence**: 80%
- **where**: item 35, `stop.radio-held-reminder.sh`
- **verdict**: —
