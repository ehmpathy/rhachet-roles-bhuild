# a001 — a receiver's host reads its own input box

## .statement

a phone text reaches a receiver only when the receiver seat's host reads that seat's input box as
idle and clear. the host belongs to the receiver's tree, on the rhachet that host loaded when its
seat was enrolled; the phone cannot make it read.

## .baseline

a seat whose host runs a rhachet that reads the box claude code draws: its text is said once the
seat sits idle at its prompt.

## .boundary cases

- the box's top rule carries the seat's label, and the host's rhachet reads only a bare rule: the
  host never reads the box, so every text to that seat waits
- the receiver's tree takes a rhachet that reads the label, and the seat's host was enrolled before
  it: the host keeps its old read until the seat gets a new host
- claude code draws a box shape no rhachet release reads yet: every seat waits, on every tree

## .evidence

- measured 2026-10-15, rhachet 1.49.2: six consecutive says to an idle, labeled seat, all withheld
- measured 2026-11-29, rhachet 1.54.4: a labeled idle box reads `focus: unrecognized`
- the cure that reads a labeled rule is rhachet#735, open; its release is asked in rhachet#878

## .strength

weak today: no published rhachet reads a labeled top rule. strong once a cured release ships and a
receiver's seats get new hosts.

## .blast radius

every text to the affected seat waits QUEUED; none is lost, none is pasted over a human, and none is
said twice. the sender loses time, not data.

## .required response on each break

surfaced, never absorbed:

- the text stays QUEUED in the sender's thread, under `peer not at its prompt (mid-turn, or an
  unrecognized screen) · see phone.text --help`
- the line names no remedy, since the busy and the stuck read the same; it names only where to read
- `phone.text --help` names a read-only check of the peer's live box, then the stale-host fix
- open: the phone package's peer floor (`>=1.43.1`) admits every uncured release. it rises to the
  first cured release once one ships; until then a consumer on an uncured pin is not warned at
  install
- open: the thread cannot tell a stuck text from a busy one, so the fix stays one read away rather
  than on the line. a per-text count of says would let it name the fix for a stuck text alone
  (`.dream/v2026_11_29.feature.phone-reason-names-a-stale-host-after-n-says.md`)

## .review by

2027-02-28, or the day a rhachet release carries #735, whichever comes first.
