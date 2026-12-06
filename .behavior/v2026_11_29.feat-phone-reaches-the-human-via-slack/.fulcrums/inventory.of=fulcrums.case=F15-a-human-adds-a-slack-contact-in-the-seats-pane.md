# F15 · a human adds a slack contact in the seat's pane, and only a human

- **generalized (S10)**: the core owns the rule for every adapter: any `adapt=` contact needs a human; the meter never admits one, whatever the supplier

- **fork**: the extant contact rules (a human, or a clone whose `phone.contacts.uses` meter allows it) · a slack address always needs a human, meter or not
- **taken**: always a human. the wish binds it ("only a human grants a seat the right to text a human"), and a channel reaches humans too. the human runs `! rhx phone.contacts set …` in the seat's pane: that shell has a tty and the seat's `RHACHET_CLONE_SERIAL`, so `getOnePhoneSelf` and `isPhoneCallerHuman` both pass with no change. a drop stays under the extant rules: it narrows reach
- **rework**: clean: one kind check in the contact set's gate
- **the risk**: `getOnePhoneSelf.ts:15` says rhachet sets `RHACHET_CLONE_SERIAL` "in every tool call a clone makes", which reads as injected per tool call, not set on the pane's process. if a `!` shell lacks it, the pane door fails. the fallback is a human shell anywhere in the tree with a `--for @:<clone>` flag on `phone.contacts set`, which names the seat the way `@:` already does; a tty still gates it
- **confidence**: 60%. whether a pane's `!` shell has the serial is the first check at execution. a clone may still set `__I_AM_HUMAN=true`, as for every human gate of the package
- **where**: case=1 [t7]; cells x05, x12, x42, x43
- **verdict (execution, round i006)**: the fallback is taken. a probe of the harness shell, where a `!` command most likely runs, read `process.stdin.isTTY` undefined and no `__I_AM_HUMAN`, though `RHACHET_CLONE_SERIAL` was set: the serial passes, the tty does not, so the pane door refuses a human. `phone.contacts` gains `--for @:<clone>` (a slug, a serial, or its first 8 hex); a human runs it from his own terminal anywhere in the seat's tree, where the tty gate stays true. a clone may name only its own seat. every hint that named the pane names this door. the pane door is not removed: if a human's pane does carry a tty, the bare command still works there
