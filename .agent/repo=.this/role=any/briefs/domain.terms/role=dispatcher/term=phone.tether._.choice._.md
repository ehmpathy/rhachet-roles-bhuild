# domain.term: tether

term.chosen   = tether
term.kind     = noun
term.boundary = phone
term.synonyms.forbidden:
- line (a line of text, a log line, a code line, a phone line in general)
- stream (stdin and stdout are streams; it names how bytes flow, not what carries them)
- trunk (telephony jargon; a reader outside telephony needs a gloss)
- link (taken: `link()`, the atomic write of a spool entry)
- tunnel (taken: `term=grove.tunnel`, the ssm tunnel)
- connection, session (generic: an ssh connection or session is part of a tether, not the whole)

## .what

one long-lived connection from a laptop's phone exchange to one grove, over which that grove's spool reaches the laptop.

- **the laptop opens it**, by outbound ssh; a grove can never open one, so no port opens on a laptop
- **one per grove**, for each grove in the laptop's forest that answers; every tree on that grove rides the same tether
- **two ends**: the exchange on the laptop, and a reader on the grove that the tether starts and that ends with it
- **it carries**: each spool entry down to the laptop, each ack back up to the grove, and a heartbeat every 30s
- **it ends** when the grove leaves the forest, when the laptop sleeps or drops off the network, or when the exchange stops; a dropped tether is redialed, and a scan of the spool follows

```
laptop                                   grove
exchange ════════════ tether ════════════ reader ── spool
   (opens it, by ssh)        (entries ↓, acks ↑, heartbeat)
```

## .refs

- `.behavior/v2026_12_04.feat-phone-grove-to-local-pull/1.vision.yield.md` — the design
- `.behavior/v2026_12_04.feat-phone-grove-to-local-pull/constraints/domain=phone.exchange/` — the invariants that govern it
- `term=phone.exchange._.choice._.md` — the laptop end, which owns every tether
- `term=phone.spool._.choice._.md` — what a tether reads
- `term=phone.puller._.choice._.md` — the grove's record that a laptop reads it

## .reason

see `term=phone.tether._.choice.reason.md`.

---

written by human + beaver 🦫
