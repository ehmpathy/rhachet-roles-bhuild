# a001 — a receiver's host reads its own input box

## .statement

a phone text reaches a receiver only when the receiver seat's host reads that seat's input box as
idle and clear. the host belongs to the receiver's tree, on the rhachet that host loaded when its
seat was enrolled; the phone cannot make it read.

## .baseline

a seat whose host runs a rhachet that reads the box claude code draws (1.54.8 or later): its text is
said once the seat sits idle at its prompt.

## .boundary cases

- the box's top rule carries the seat's label, and the host's rhachet reads only a bare rule: the
  host never reads the box, so every text to that seat waits
- the receiver's tree takes a rhachet that reads the label, and the seat's host was enrolled before
  it: the host keeps its old read until the seat gets a new host
- a panel drawn over the box: the host reads no box until the panel closes, then the text is said
- claude code draws a box shape no rhachet release reads yet: every seat waits, on every tree

## .evidence

- measured 2026-10-15, rhachet 1.49.2: six consecutive says to an idle, labeled seat, all withheld
- measured 2026-11-29, rhachet 1.54.4: a labeled idle box reads `focus: unrecognized`
- rhachet 1.54.8 reads a labeled top rule; `src/.test/rhachetCloneInputState.integration.test.ts`
  proves that read on the release this package depends on

## .strength

strong on a host that runs 1.54.8 or later. weak on a host enrolled before its tree took that
release: it keeps the old read until it is relaunched.

## .blast radius

every text to the affected seat waits QUEUED; none is lost, none is pasted over a human, and none is
said twice. the sender loses time, not data.

## .required response on each break

surfaced, never absorbed:

- the text stays QUEUED in the sender's thread, under `peer screen unread: no input box it can read
  (a labeled box rule, or a panel over the box); upgrade its rhachet, then relaunch the clone once it
  is idle`
- later texts to that seat read `behind <alias>`, so the sender sees which text they wait on
- `phone.text --help` names a read-only check of the peer's live box, then the relaunch commands
- the package's peer floor is `rhachet >=1.55.0`, so a consumer on an older pin is warned at install
- open: the reason does not say how long a text has waited, so a stall of hours reads like a one-tick
  boot. a cure changes the stored record

## .review by

2027-02-28.
