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

the place on a grove where a text waits for a peer the grove cannot reach, until that peer pulls it.

```
<spoolDir>/grove=<peer>/tree=<tree>/<uuid>.json     # one entry per text, one json line
<spoolDir>/grove=<peer>/.puller                     # the peer has pulled here (term=phone.puller)
```

- written by the sender's grove (`daoPhoneSpool.set`), read and emptied by the peer's pull
- an entry leaves the spool by an ack on the next pull, or by a withdraw before the pull
- the sender's own `out` copy stays QUEUED, `awaits pull from <peer>`, while the entry waits

## .refs

- `src/access/daos/daoPhoneSpool/index.ts`
- `src/access/sdks/sdkPhoneGrove.ts` — `asPullCommand`, the shell that reads and acks it
- env `PHONE_SPOOL_DIR`, default `~/.rhachet/storage/repo=bhuild/role=dispatcher/phone.spool`

## .reason

see `term=phone.spool._.choice.reason.md`.

---

written by human + beaver 🦫
