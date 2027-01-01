# domain.term: puller

term.chosen   = puller
term.kind     = noun
term.boundary = phone
term.synonyms.forbidden:
- poller (names a cadence; a tether has none)
- client
- subscriber

## .what

a grove that no peer can open a connection to, and so collects its texts from their spools over a
tether it opens itself: in practice, a laptop with no inbound port.

- a grove becomes a known puller on a peer when its tether first reaches there; the grove reader
  leaves `<spoolDir>/grove=<puller>/.puller` on that peer, and touches it each heartbeat
- a send to a grove that is neither in the registry nor a known puller is refused, with both cures
  named (`getAllPhonePeers`)

## .refs

- `src/access/daos/daoPhoneSpool/index.ts` — `isPullerKnown`, `getOnePullerSeenAt`
- `src/domain.roles/dispatcher/skills/work/phone.spool.read.mjs` — the writer of the marker
- `term=phone.tether._.choice._.md` — how a puller reaches a grove

## .reason

see `term=phone.puller._.choice.reason.md`. an open dispute there asks whether the word should yield
to the tether's own words.

---

written by human + beaver 🦫
