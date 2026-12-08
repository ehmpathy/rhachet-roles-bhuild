# F2 — the bound is 10 min of any withheld kind, read off a `.withheld` sidecar's mtime

- **fork:** (a) wall-clock span read off the `in` copy's mtime · (b) a count of withheld says, kept in daemon memory or a new record field · (c) wall-clock span read off a `<key>.withheld` sidecar, findserted on the first withheld say and removed only when the text settles
- **taken:** (c). the vision first said the sidecar is removed "on any other outcome or settle"; F15 overturned that at r010 i005 blocker.1, since a dead tick would reset the bound. the settle is the one deleter, and the vision's clock line is superseded by this entry. first guessed (a); the assumptions review overturned it:
  - the copy is rewritten on each reason change (`setPhoneTextReasonIfChanged.ts`). the stall write is one such change, so under (a) the next tick reads a fresh mtime and the mark clears itself
  - a box that flaps between withheld kinds rewrites the copy on each flap, so under (a) the clock never passes the bound: the #768 wait, back by another road
  - (c) is written once, so neither write moves it. it survives a daemon restart, like (a), and adds no field and no clock to any record, which keeps the record's "mtime answers when" design (`PhoneTextRecord.ts:12`). (b) resets on a restart, or grows the record
- **value:** 10 min. a human mid-type clears in seconds to minutes; the #768 case ran ~6h. 10 min = 200 ticks at 3s
- **rework:** clean. one sidecar gen (`genPhoneTextWithheldClock`), one delete on settle (`daoPhoneMailbox.set`), one constant, one read
- **confidence:** 70%. the value is a judgment, with no measured distribution of human type spans; the sidecar adds one file per waited text
- **where:** `src/domain.operations/phone/daemon/setPhoneDeliveriesOfTree.ts`, `src/access/daos/daoPhoneMailbox/index.ts`, `src/contract/cli/phoneDaemon.ts`
- **verdict:** — (the slug keeps its first name, so the summary and the entry stay linked)
