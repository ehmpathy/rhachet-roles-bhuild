# domain.term.choice.reason: tether

## .etymology

a tether is a cord that ties a boat or an animal to a fixed point, so it can range but not drift off. the image fits on each count: the laptop is the fixed point, tied to each grove it tends; the laptop's end is the end that ties on, never the grove's; and the cord is slack and quiet until a text runs down it. it is also the common word for a phone that shares its network with another device ("tether a laptop to a phone"), so a reader meets it with the right shape already in mind.

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `line` | read four ways in one doc: a line of text, a log line, a line number, and a phone line. a table that said "governs: the grove, the line" could not be read one way |
| `stream` | names the flow of bytes, not what carries them; collides with stdin, stdout, and the ssh channel's own stream |
| `trunk` | exact in telephony (the circuit between two exchanges), but a reader outside telephony needs a gloss; the wisher found `tether` more intuitive |
| `link` | taken by `link()`, the call that makes a spool entry visible whole (i011) |
| `tunnel` | taken by `term=grove.tunnel`, the ssm tunnel a tether replaces for this purpose |
| `connection`, `session` | an ssh connection or session is one part of a tether; the tether also names the grove-side reader, the ack, the heartbeat, and the redial |

## .evidence

- the vision's first draft used `line` and `stream` for this one concept; the wisher read a constraints summary that said "the grove half of a line" and could not tell what it meant
- scenario: the exchange starts → asks the supervisor for the forest → opens a tether to each live grove → a crew texts the director → the grove's reader sees the spool entry and sends it down the tether → the laptop keeps it and acks up the tether → the reader removes the entry
- the wisher chose `tether` over `trunk` as the most intuitive of the candidates offered

## .invariants

- a laptop has at most one tether to each grove (`i004`)
- a tether exists exactly for each live grove in the laptop's forest (`i012`)
- no grove-side reader outlives its tether by more than 30s (`i010`)
- a dropped tether strands no text (`i005`)

## .disputes

### dispute: trunk — raised 2026-12-05 — status: RESOLVED (canonical stays)
- raised.by  = beaver (the driver), as the first proposal
- claim      = `trunk` is the telephony term for a circuit between two exchanges, and pairs with `phone.exchange`
- counter    = it needs a gloss for a reader outside telephony; `tether` reads right on first sight
- resolution = the wisher chose `tether`; `trunk` is a forbidden synonym

---

written by human + beaver 🦫
