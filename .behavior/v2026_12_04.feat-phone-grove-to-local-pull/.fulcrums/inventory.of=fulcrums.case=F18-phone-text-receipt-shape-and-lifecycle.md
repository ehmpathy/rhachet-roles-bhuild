# F18 — the shape and life of `PhoneTextReceipt`

## .the fork

the wisher asked for a receipt kept at least 24h, as a formal dobj. open: what it records, where, who removes it, and whether a refusal leaves one.

## .taken

- a domain literal, unique by the text uuid: `text`, `tree`, `takenBy`, `takenAt`, `answer` (`KEPT` | `REFUSED`), `reason` (null when KEPT)
- a file beside the entry: `grove=<laptop>/tree=<tree>/<uuid>.receipt.json`, under the phone's storage, never under git, so `takenAt` breaks no timestamp rule
- the grove reader writes it on the ack, atomic as i12, before it removes the entry, so the grove always has one or the other
- a refusal leaves one too: the withdraw and `get` must answer for a refused text as for a kept one
- the grove reader removes a receipt once 24h old, on start and on each heartbeat; a day is a floor, so a grove no laptop reaches keeps its receipts
- the name drops `read`: a refused text has one, and a kept text may not be read by the seat yet

## .rework: clean

the receipt is new; no caller reads it yet. a change of field or path touches the dao, the grove reader, `del`, and `get`.

## .confidence: 75%

low spots: whether `get` should show a receipt as its own status rather than a QUEUED reason (it shows a reason, so the status set stays fixed); whether the out copy should settle from the receipt at once, rather than wait on the mirror.

## .where

`1.vision.yield.md` (`.the receipt`, i15), `constraints/domain=phone.spool/…i014…`, `daoPhoneSpool`.

## .verdict

open.
