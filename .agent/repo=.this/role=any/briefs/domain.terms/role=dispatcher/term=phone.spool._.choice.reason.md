# domain.term.choice.reason: spool

## .etymology

`spool` is the unix word for a directory where outbound work waits until its consumer collects it:
`/var/spool/mail`, `/var/spool/cups`, `/var/spool/cron`. in every unix use the sense is the one
here: a producer that cannot hand work to its consumer directly lays it down in a known dir, and the
consumer takes it.

that is exactly the grove's position. it cannot ssh into a laptop, so it lays the text down and the
laptop's exchange takes it, down the tether the laptop dialed out.

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `mailbox` | already taken by the seat's own copies (`daoPhoneMailbox`). a spool entry is not in any seat's mailbox; it is the step before one |
| `outbox` | names a per-sender place; the spool is per-receiver (`grove=<peer>/tree=<tree>`), shared by every sender on the grove |
| `queue` | the spooled text's `out` copy is already `QUEUED`; a second sense of the same stem in one sentence ("the queue's QUEUED text") reads two ways |
| `buffer` | implies in-memory and bounded; the spool is on disk and survives a reboot of either end |

the human's own words for it, in the wish, were "mailbox" and "checks for mail"; the vision kept the
concept and moved the word, since `mailbox` is a contract name already.

## .evidence

- the vision's research appendix (`.behavior/v2026_12_04.feat-phone-grove-to-local-pull/appendix/research.transport-options.md`)
  weighed six transports; a grove-side spool won on security, as no port opens on the laptop
- scenario: a grove clone texts a laptop seat → the grove writes the spool entry → the grove reader
  offers it down the laptop's live tether within a second → the laptop keeps it in the seat's inbox
  and acks it → the reader writes the receipt and removes the entry

## .invariants

- an entry is one line of json, `{ v: 1, record }`; any other shape is logged with its path and cure, never acked
- a spool for a peer exists only once that peer's tether has reached here (`.puller`), so a typo in a grove
  name is refused, never spooled into a void

## .disputes

none open.

---

written by human + beaver 🦫
