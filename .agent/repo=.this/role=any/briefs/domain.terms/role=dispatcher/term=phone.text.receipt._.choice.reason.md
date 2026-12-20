# domain.term.choice.reason: receipt

## .etymology

a receipt is what a sender keeps once the other side signs for a delivery: proof it changed hands, with who and when. that is this record exactly. the grove keeps it once the laptop answers, and it names the laptop and the time. the mental picture already says "the ack is the receipt"; the dobj makes that the record left behind.

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `tombstone` | a deletion marker; it says a record is gone, not that someone answered for it |
| `ack` | the message the exchange sends up the tether; one ack, then a receipt that outlives it |
| `read receipt` | the wisher's first phrase. a refused text also leaves one, and the seat may not have seen a delivered text yet, so `read` overclaims; the dobj name drops it |
| `marker` | taken twice already: the reach marker and the read marker |

## .evidence

- the wisher asked that the spool keep receipts for at least 24h, then that they be a formal dobj, `PhoneTextReceipt`
- scenario: a crew texts the director → the grove reader sends the entry down the tether → the tree's sock keeps it → the ack comes up → the grove reader writes the receipt, then removes the entry → the crew runs `phone.text del` a minute later → refused: taken by pop-os, a minute ago → a day later the receipt is removed
- shape: `[...noun]` with no status suffix, as a domain literal: identity is the text

## .invariants

- at least 24h after an answer, the receipt exists (`i014`)
- the entry, its receipt, or both exist at every moment until the receipt is a day old (`i014`)
- one receipt per text uuid

## .disputes

none open.

---

written by human + beaver 🦫
