# domain.term: exchange

term.chosen   = exchange
term.kind     = noun
term.boundary = phone
term.synonyms.forbidden:
- daemon (taken: the tree's phone daemon, one per tree, which says texts into panes)
- hub, broker (imply a third party between sender and receiver; the exchange is the receiver's own)
- switchboard (a human operator who routes calls by hand; the exchange routes by the text's tree)
- server (it serves no inbound connection; it only dials out)

## .what

the one process per laptop that owns its tethers: it opens a tether to each live grove in the
laptop's forest, takes each text that comes down one, and hands the text to the seat of its tree.

- **one per laptop**, never one per tree; every tree on the laptop shares it (i004)
- **it owns the tethers**: reconciles them to `rhx git.grove.list` on start and on each poke
  (`phone.daemon set`, SIGHUP), so each live grove has one (i012); the forest itself is the
  supervisor's (i013)
- **it owns no spool file**: each entry and its receipt live on the grove; the exchange answers
  `kept` or `refused` up the tether
- **its lock and log** sit in `PHONE_EXCHANGE_DIR`, default `phone.exchange` beside the spool

```
grove-a ── tether ──┐
grove-b ── tether ──┼── exchange (laptop) ──▶ tree seats
grove-c ── tether ──┘
```

## .refs

- `src/access/daos/daoPhoneExchange/index.ts` — the lock and the log
- `src/domain.operations/phone/exchange/` — `genPhoneExchange`, `runPhoneExchange`,
  `setPhoneExchangeTethers`, `runPhoneTether`
- `term=phone.tether._.choice._.md` — what it keeps open

## .reason

see `term=phone.exchange._.choice.reason.md`.

---

written by human + beaver 🦫
