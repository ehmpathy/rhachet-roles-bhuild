# F35 — the withdraw's two cross-grove checks stay two, not one route enum

## .the fork

`delPhoneTextAtPeer` asks `to.grove !== groveSelf` before the receipt read, then asks the text's
own record whether it is spool-bound, then falls to the push. a reviewer asks for one named route
(`spooled | push | local`) that every branch reads.

- **a.** one route enum, each branch a named case
- **b.** keep the two predicates, each named for what it decides, with a `.note` on the residuals

## .taken — b

- the two predicates decide different things, so one enum would merge them:
  - the receipt check keys on the **grove** alone. it must run for any text bound for another
    grove, since a seat at a modal mirrors its wait reason over `spooled for`, and the text still
    belongs to the laptop (E7, E8)
  - the spool delete keys on the **record's reason**, read from the text itself, never from the
    live registry (F10)
- a text can pass the first check and not be spool-bound (its reason was mirrored over). an enum
  would class it as `push` and skip the receipt read, which is the exact false withdraw E7 forbids
- the header `.note` names the two residuals that remain, and the race is caught as F34's dream

## .rework — clean

an enum can land later behind the same two checks, inside `delPhoneText.ts` alone. no caller moves.

## .confidence — 80%

## .where

- `src/domain.operations/phone/text/delPhoneText.ts` (`delPhoneTextAtPeer`)

## .verdict

—
