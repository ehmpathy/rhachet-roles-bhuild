# F34 — the points disputed in peer round i006 (l3: r10, r11)

- rework: clean
- confidence: 75% — each is a shape a later round can take whole; the egress point (r11 blocker.1) is the least sure
- status: open for the commander

## .the forks

| lane · concern | the point | taken | why |
|---|---|---|---|
| r11 · blocker.1 | the book [i001] and the cap [i003] guard one caller (`setPhoneTextViaAdapter`); the registry should hand out a `PhoneAdapterSendable` whose `emit` runs book, cap and secret together | defer, to the second caller | today one path calls `emit`, and it runs all three gates before a byte leaves; each gate is proven at that path. the book needs the seat and the cap needs the ledger write, so a sendable adapter binds the seat into the registry, which is built once per process before a seat is known. the reply leg (F6) and the alarms seed are the second caller; the sendable shape lands with that caller, fit to two instances. the secret gate stays at the egress, since it needs no seat |
| r10 · nitpick.3 | `phone.auth get` reads `set` for a dead token, never `proven` | keep | `get` reads the marks and the receiver registry only; it never calls slack (repaired in i004, so a read never unlocks or posts). the proof of a token lives at `gen` and `set`, and a dead token surfaces at the first send as REFUSED `invalid_auth` with the `set` command |
| r10 · nitpick.4 | a new host walks the guide, then learns it has no keyrack (`host manifest not found`) | keep, per F26 | no public keyrack call tells a host with no keyrack apart before the prompt; the refusal names the init. a host-ready read is a reseed dream (F26) |
| r10 · nitpick.6 | x37, a body of 4001–8000 characters, reads DELIVERED though slack splits it | keep, itemized | the words arrive whole, split across slack's display blocks; the cap of 8000 is the phone's own. the inventory entry stays itemized, not demoed |
| r10 · nitpick.7 | only `os.secure` crosses the cli; `aws.params` is fake-keyrack integration only | defer | the acceptance scene runs on one host with no aws account; the scoped-name round trip is proven at integration with the keyrack's own key shape. a live `aws.params` run is the human's, with F27 |

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i006.*.r010.*` and `*.r011.*`

## .verdict

open — the commander may take any entry; each rework is clean.
