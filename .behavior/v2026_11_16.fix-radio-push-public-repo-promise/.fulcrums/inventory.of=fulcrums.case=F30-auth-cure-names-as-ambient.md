# F30: the promise gate's auth cure names `--auth as-ambient`, not `--auth as-human`

## .the fork

main's #712 split the gh login in two: `as-human` refuses where the git email is ehmpath, and `as-ambient`
is the gh login under any identity. the auth-cause nudge (F27) and the held row's fix line hand back a
command under the gh login. the fork:

- **a.** keep `--auth as-human`: right on a human box, refused on an ehmpath box, whose refusal names the fix
- **b.** name `--auth as-ambient`: runs on both, and is what `as-human` meant when F27 was taken
- **c.** read the box's email, and name the value that fits

## .taken: b, and why at the time

- **the nudge's contract is a command that re-runs as typed.** a clone's box is an ehmpath box, and clones
  are the common pusher, so `a` hands most callers a command that refuses
- **no sense changes:** `as-ambient` is the prior `as-human`, under its new name
- **`c` reads an identity on a fault path.** main put that in a dream for its own hints; this follows it

main's hints outside the promise gate still say `as-human`; that dream owns them.

## .rework

clean. three strings: the nudge's auth cure, the held row's first fix line, the hold's claim.

## .confidence, and why it is low

80%. `as-ambient` sends under whoever is logged in, so a robot box with a human gh login writes as that
human. `as-human` did the same before #712, but #712 made that refusal on purpose.

## .where

`asRadioPromiseNudgeOutput.ts`, `asRadioQueueFixLines.ts`, `asRadioPromiseHoldDetail.ts`
