# F22 — the exchange tethers every grove the list names, not only the ones it probed `live`

## .the fork

i13 says the open tethers are the groves in the forest "that answer", read via `git.grove.list --json`. the exchange can:

1. call the list with its probe, and tether only the records whose `.tunnel` is `live`
2. call the list with `--no-probe`, and tether every readable record; the tether's own dial is the probe, and its backoff redials a grove that does not answer

## .taken

2. a probe verdict is stale the moment it is read: a grove probed `down` at the reconcile and up a minute later would get no tether until the next `phone.daemon set`, the very gap the vision's line on backoff closes ("a grove in the forest that does not answer is redialed with backoff, and opens the moment it answers"). the probe also costs a tcp connect per grove at each reconcile. an unreadable record is skipped, logged with its name

## .rework

clean: one flag on the list call and one filter on `.tunnel`.

## .confidence

80%: i13's words "that answer" read as option 1; the vision's own line on backoff reads as option 2. the two are reconciled if "the groves that answer" means "the tethers that are up", which is what option 2 yields.

## .where

`src/access/sdks/sdkGroveList.ts` · `src/domain.operations/phone/exchange/setPhoneExchangeTethers.ts`

## .verdict

open
