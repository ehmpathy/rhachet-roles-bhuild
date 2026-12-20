# domain.term: spool

term.chosen   = spool
term.kind     = noun
term.boundary = phone
term.synonyms.forbidden:
- mailbox (taken: a seat's own inbox and outbox, `daoPhoneMailbox`)
- outbox
- queue (collides with the `QUEUED` status a spooled text carries)
- buffer

## .what

the place on a grove where a text waits for a peer the grove cannot reach, until that peer's tether
takes it.

```
<spoolDir>/grove=<peer>/tree=<tree>/<uuid>.json           # one entry per text, one json line
<spoolDir>/grove=<peer>/tree=<tree>/<uuid>.receipt.json   # the peer's answer, once taken
<spoolDir>/grove=<peer>/.puller                           # the peer's tether reached here (term=phone.puller)
```

- written by the sender's grove (`daoPhoneSpool.gen`); offered down the peer's tether by the grove
  reader (`phone.spool.read.mjs`), one entry at a time
- an entry leaves the spool once the peer answers it: the reader writes the receipt
  (`daoPhoneSpool.genReceipt`), then removes the entry. a withdraw removes it first, if no tether
  offered it yet (`daoPhoneSpool.isEntryPulled`)
- the sender's own `out` copy stays QUEUED, `spooled for <peer>`, while the entry waits; the
  receipt (`daoPhoneSpool.getOneReceipt`) names the peer's answer once it lands

## .refs

- `src/access/daos/daoPhoneSpool/index.ts`
- `src/access/sdks/sdkPhoneGrove.ts` — `asTetherCommand`, the ssh that runs the grove reader
- `src/domain.operations/phone/exchange/runPhoneTether.ts` — the laptop side of the tether
- env `PHONE_SPOOL_DIR`, default `~/.rhachet/storage/repo=bhuild/role=dispatcher/phone.spool`

## .reason

see `term=phone.spool._.choice.reason.md`.

---

written by human + beaver 🦫
