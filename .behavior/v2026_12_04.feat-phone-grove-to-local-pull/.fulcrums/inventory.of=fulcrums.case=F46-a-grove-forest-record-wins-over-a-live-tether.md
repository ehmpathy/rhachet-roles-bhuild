# F46 — a laptop the grove's forest names is pushed to, even while its tether is live

## .the fork

r010 round 3, nitpick.2: `setPhoneTextCopies` pushes when the grove's forest names the laptop, and
spools only when it does not. a laptop both named there and tethered, which takes no inbound ssh,
gets FAULTED and never the spool.

- **a.** spool whenever the laptop's reach marker is fresh, whatever the forest says
- **b.** the forest record wins; a grove that names a laptop asserts it reaches that laptop by push

## .taken — b

- a forest record is a choice a human made (`git.grove.wake <laptop>` run on the grove). the send
  honors it, as it does for every grove
- the bound of this change is no inbound port on a laptop, so a grove that names a laptop in its
  forest is the misfit, and the FAULTED headline already names the exchange road as the cure
- (a) would make a fresh marker silently override a record, and a stale marker silently restore
  it: the route would flip with the laptop's sleep, with no line to say which road a text took

## .rework — clean

one branch in `setPhoneTextCopies`: read the reach marker before the forest. its test is a send to
a laptop that is both named and tethered.

## .confidence — 75%

## .where

- `src/domain.operations/phone/text/setPhoneTextCopies.ts`
- `src/domain.operations/phone/render/asFaultHeadline.ts`

## .verdict

—
