# F04 — a send to a grove with no registry record is spooled only if that grove has pulled here before

## .the fork

- **A (taken)**: each pull leaves a marker `<spoolDir>/grove=<puller>/.puller` on the grove it pulls. a send to a grove with no registry record: marker present → spool, QUEUED, `awaits pull from <grove>`; absent → REFUSED at once, reason names both fixes
- **B**: any grove with no registry record → spool
- **C**: a registry record on the grove that declares `reach: pull`

## .taken, why

- B turns a typo (`grove=pop-oss`) into a text that waits forever. a pit of failure
- C asks a human to write a record on every grove for every laptop; the pull already proves the route, so the marker is that record, written by the act that proves it
- A keeps the typo loud, and the first pull from a new laptop arms its groves with no human step

## .the refusal

```
REFUSED · no route to pop-os: start the phone daemon on pop-os so it pulls from this grove (rhx phone.daemon set), or register pop-os here (rhx git.grove.wake pop-os)
```

## .rework

clean: one predicate in `setPhoneTextCopies`.

## .confidence — 75%, low because

the first text from a grove to a laptop that has never pulled from it is refused, not queued, even when the laptop's daemon will start soon. the refusal names the cure; the sender resends.

## .where

`src/domain.operations/phone/text/setPhoneTextCopies.ts`
