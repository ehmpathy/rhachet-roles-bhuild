# domain.term: puller

term.chosen   = puller
term.kind     = noun
term.boundary = phone
term.synonyms.forbidden:
- poller (names the cadence, not the direction)
- client
- subscriber

## .what

a grove that reaches its peers only by outbound ssh, and so collects its texts from their spools: in
practice, a laptop with no inbound port.

- a grove becomes a known puller on a peer when its daemon first pulls there; the pull leaves
  `<spoolDir>/grove=<puller>/.puller` on that peer
- a send to a grove that is neither in the registry nor a known puller is refused, with both cures
  named (`getAllPhonePeers`)

## .refs

- `src/access/daos/daoPhoneSpool/index.ts` — `isPullerKnown`
- `src/domain.operations/phone/daemon/setPhonePullsOfTree.ts`

## .reason

see `term=phone.puller._.choice.reason.md`.

---

written by human + beaver 🦫
