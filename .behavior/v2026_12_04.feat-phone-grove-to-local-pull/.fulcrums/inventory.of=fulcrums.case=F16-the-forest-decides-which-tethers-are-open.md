# F16 — the forest decides which tethers are open, read via `git.grove.list --json`

## .the fork

which groves does the exchange keep a tether to?

- A: every grove in the forest, opened at start and kept open for good
- B: findsert on the first text out to a grove, close after 3 idle days
- C: each grove in the laptop's forest that answers, read through the supervisor's skill; reconcile on start, on `phone.daemon set`, and when `git.grove.wake` or `git.grove.prune` finish

## .taken: C

- B leaves a cold crew unable to reach the director after three quiet days; C keeps a grove in the forest reachable at any time
- C has no clock and no path watch: the forest changes only through supervisor skills, and those call the reconcile
- the supervisor owns the registry, so the phone reads it only through `git.grove.list --json` (i14 in the vision, `i013` in the inventory); four direct reads move onto the skill

## .rework: clean

the reconcile is one function; a switch to A or B changes when it runs, not who calls the sock.

## .confidence: 90%

the shape is the one the wisher gave. low spot: `git.grove.list` probes every grove; its latency at reconcile is unmeasured.

## .where

the exchange's reconcile, `git.grove.wake.sh`, `git.grove.prune.sh`, `sdkPhoneGrove.ts:102`, `isPhoneGroveKnown`, `runPhoneDaemon`.

## .verdict

ruled for by the wisher (S4).
