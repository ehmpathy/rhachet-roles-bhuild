# domain.term.choice.reason: exchange

## .etymology

a telephone exchange is the central office where every line of a district meets, and where a call
is switched to the line it was meant for. the laptop's process is that office: every grove's tether
meets there, and each text is switched to the seat of its tree. the word pairs with the phone the
role already speaks (`phone.text`, `phone.contacts`, `phone.daemon`), and the vision named its own
design "a central phone exchange".

## .why not the rejected words

| ⛔ word | why it distorts |
|---|---|
| `daemon` | taken by the tree's phone daemon. the two differ on the axis that matters: one per tree, which says texts into panes, versus one per laptop, which collects texts from groves |
| `hub`, `broker` | each implies a party between sender and receiver that both trust. the exchange belongs to the receiver's laptop; the sender's grove never talks to it except over the tether the laptop opened |
| `switchboard` | a human operator who routes by hand; the exchange routes by the text's own `tree` field |
| `server` | a server takes inbound connections. the exchange takes none (no inbound port on a laptop); it only dials out |

## .evidence

- dimensional walk, the vision's term table: `exchange` set against `a sock` (one per tree, owned by
  rhachet, the hand-off target) and `a tree's daemon` (one per tree, the pane say). the per-laptop
  cell was empty, and the exchange fills it
- scenario: the laptop boots → the exchange starts → asks the supervisor for the forest → opens a
  tether to each live grove → a crew on grove-a texts the director → the exchange takes the text
  off grove-a's tether → hands it to the director's tree → answers `kept` up the tether
- enumeration: today one laptop (pop-os) tethers each grove of its forest; a second laptop would run
  its own exchange, and a grove spools for each laptop apart (`grove=<laptop>` dirs)

## .invariants

- one exchange per laptop (`i004`): its lock refuses a second
- the open tethers are exactly the live groves of the laptop's forest (`i012`)
- the exchange reads the forest only through `git.grove.list` (`i013`)

## .disputes

none open.

---

written by human + beaver 🦫
