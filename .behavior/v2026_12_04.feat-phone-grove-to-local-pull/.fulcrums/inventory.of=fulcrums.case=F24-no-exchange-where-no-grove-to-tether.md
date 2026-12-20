# F24 — no exchange starts where the forest names no grove to tether

## .the fork

`phone.daemon set` findserts the exchange. it runs in every tree, on a laptop and on a grove alike. where the forest names no grove beside this one, a started exchange has zero tethers and lives forever, since i13 forbids an idle timer. the choice:

1. start the exchange only where the list names a grove beside this one; a live exchange is still signalled, so an emptied forest closes its last tethers
2. start it everywhere; an empty exchange is one idle process per box
3. start it only on a box that takes no ssh (a laptop), by a marker or a config flag

## .taken

1. the list is already read for the reconcile, so the gate costs no new read; a grove with no forest of its own never grows a resident process it can not use. the next `phone.daemon set` after a grove joins the forest starts it, and `git.grove.wake` calls that set (step 4)

## .rework

clean: one guard in `genPhoneExchange`; option 2 deletes it.

## .confidence

80%: a laptop whose forest is filled by hand, with no wake or prune that calls `phone.daemon set`, has no exchange until a set is run. the refusal hint for a spooled text already names `rhx phone.daemon set`, so the cure is on the screen where the gap shows.

## .where

`src/domain.operations/phone/exchange/genPhoneExchange.ts`; clamp `genPhoneExchange.integration.test.ts` [case1], [case3]

## .verdict

open
