# domain.term.choice.reason: puller

## .etymology

the agent noun of `pull`, the act the phone contrasts with `push`: a push grove writes into the
receiver's inbox over ssh; a puller collects from the sender's spool over a connection it opens
itself. the pair names the one axis that varies, which side opens the connection.

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `poller` | names a cadence, not the direction; the tether has no cadence, and a push daemon polls its own mailbox too |
| `client` | every phone grove is a client of some ssh; the word separates no case |
| `subscriber` | implies a broker and a topic; there is neither, only a spool dir per peer |

## .evidence

- the vision's dimensions name `puller` as an axis value (live · down · absent) and walk it across
  every act (`1.vision.experience.dimensions.md`)
- enumeration: today's pullers are laptops (pop-os); a grove behind a nat with no inbound ssh would
  be one too. both reach out, neither takes ssh — the word covers both and excludes push groves

## .invariants

- a grove is a known puller on a peer ⟺ the peer has its `.puller` marker
- a puller's texts reach it only over its own tether; no peer ever opens a connection to it (i3 of
  the vision: no inbound port on a laptop)

## .disputes

### dispute: reached / laptop — raised 2026-12-20 — status: OPEN
- raised.by  = beaver (the driver), in the 5.1 backcompat review
- claim      = the v1 poll that made `pull` the act is retired; the tether's own words are `reach`
  (the marker's age is shown as "last reached this grove") and `laptop`. a marker `.reached` and
  verbs `isLaptopKnown`, `getOneLaptopReachedAt` would say what the code does
- counter    = `puller` still names the right axis (who opens the connection), and a nat'd grove
  with no inbound ssh is a puller but not a laptop; `laptop` would be too narrow
- resolution = — (the wisher's call; itemized as fulcrum F27 of
  `v2026_12_04.feat-phone-grove-to-local-pull`)

---

written by human + beaver 🦫
