# domain.term.choice.reason: puller

## .etymology

the agent noun of `pull`, the act the phone already contrasts with `push`: a push grove writes into
the receiver's inbox over ssh; a puller fetches from the sender's spool over ssh. the pair names the
one axis that varies, which side opens the connection.

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `poller` | names the cadence (every 15s), not the direction; a push daemon polls its own mailbox too |
| `client` | every phone grove is a client of some ssh; the word separates no case |
| `subscriber` | implies a broker and a topic; there is neither, only a spool dir per peer |

## .evidence

- the vision's dimensions name `puller` as an axis value (live · down · absent) and walk it across
  every act (`1.vision.experience.dimensions.md`)
- enumeration: today's pullers are laptops (pop-os); a grove behind a nat with no inbound ssh would
  be one too. both reach out, neither takes ssh — the word covers both and excludes push groves

## .invariants

- a grove is a known puller on a peer ⟺ the peer has its `.puller` marker
- a puller's texts reach it only by its own pull; no peer ever opens a connection to it

## .disputes

none open.

---

written by human + beaver 🦫
