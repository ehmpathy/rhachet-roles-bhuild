# F02 — the grove spools a pull-bound text at grove level, partitioned by grove and tree

## .the fork

- **A (taken)**: on send, write the `in` copy into `<spoolDir>/grove=<peer-grove>/tree=<peer-tree>/<uuid>.json` on the sender's grove, beside the sender's `out` copy (QUEUED, reason `awaits pull from <peer-grove>`). the puller reads its own `grove=/tree=` dir alone
- **B**: no spool; the puller scans every tree's mailboxes on the grove for `out` copies addressed to it

## .taken, why

- A: one directory read per pull; the puller sees only its own texts; the read needs no package on the grove (a list plus a read), so a grove whose phone is older still answers a pull of what a newer sender spooled
- B: the pull reads every seat's mailbox on the grove, as camper, into the laptop's process. more bytes, and the laptop parses mailboxes it has no business with

## .rework

clean: the spool dir is one dao behind `sdkPhoneGrove`; a switch to B replaces one read.

## .confidence — 85%, low because

the spool is a second copy of each pull-bound text until the ack lands; a crash between the laptop's write and its ack re-offers the text, which the `(uuid, way)` findsert absorbs (case=5).

## .where

`src/access/daos/` (new spool dao) · `src/domain.operations/phone/text/setPhoneTextCopies.ts`
