# F2 — `crew.heal`'s revive names the seat's slug

## .the fork

- **A** — teach the phone to follow a seat from a dead serial to its successor
- **B** — add `--as @:<who>` to the one revive send that omits it:
  `rhx enroll claude --as @:<who> --resume "<who>" continue`
- **C** — make `crew.reboot` itself re-enroll the seat after its respawn

## .taken — B

- the cause is one line. `crewwork.heal.sh:832` revives a husk with
  `rhx enroll claude --resume "$who" continue` and no `--as`. rhachet reads no slug from
  `--resume` (`invokeEnroll.js:440`: `slug = input.as === undefined ? null : …`), and an
  unnamed enroll always bakes a fresh, nameless clone (`computeCloneSlugDecision`). so every
  healed husk comes back slug-less, and the comment above that send (it "registers the clone as
  `@:$who`") claims what the code does not do
- `crewwork.boot.sh:292` already pairs the two flags (`--as @:$resume --resume $resume`), so B
  is a proven form, not a new one
- the `--resume "<who>" continue` half stays verbatim: a human corrected it on 2026-09-14 after
  `--continue` resumed by cwd recency rather than by name
- A has no fact to follow: a nameless fresh clone shares no key with the dead one
- C changes `crew.reboot`'s documented contract (the conversation ends) to cure a defect that
  lives one call above it

## .rework

clean: one flag in one send, plus its comment; the hatch path already passes `--as`.

## .confidence — 90%, why not higher

the 2ebbc9dd respawn was not traced to `crew.heal` by a log read. it is the one revive send in
this repo with no `--as`, and the only path in rhachet that yields a slug-less clone is an
unnamed enroll; a hand-typed enroll would also explain it, and is outside this fix.

## .where

`src/domain.roles/supervisor/skills/work/crewwork.heal.sh` → `__crew_heal_revive`, and the
header line 23 that quotes the same form
