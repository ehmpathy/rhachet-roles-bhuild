# domain.term: receipt

term.chosen   = receipt
term.kind     = noun
term.boundary = phone.text
term.synonyms.forbidden:
- tombstone (names a deletion marker; a receipt names an answer)
- ack (the message up the tether; the receipt is the record it leaves)
- read receipt (the laptop answered, which may be a refusal; nobody read it yet)
- marker (taken: the reach marker and the read marker)

## .what

the grove's record that a laptop answered one text: `PhoneTextReceipt`, a domain literal.

- **one per text**, unique by the text's uuid
- **says** which laptop took it, when, and the answer: KEPT (`kept` or `repeat`) or REFUSED, with the reason
- **written** by the grove reader on the ack, before the spool entry is removed; **removed** once 24h or more old
- **read** by `phone.text del` (refuse a withdraw after the take), `phone.text get` (say the text was taken), and the redial scan (never offer a text it covers)

```
<spool>/grove=<laptop>/tree=<tree>/<uuid>.json            the entry, until the ack
<spool>/grove=<laptop>/tree=<tree>/<uuid>.receipt.json    the receipt, for at least 24h after it
```

## .refs

- `.behavior/v2026_12_04.feat-phone-grove-to-local-pull/1.vision.yield.md` — `.the receipt: PhoneTextReceipt`
- `.behavior/v2026_12_04.feat-phone-grove-to-local-pull/constraints/domain=phone.spool/inventory.of=invariant.case=i014-a-taken-text-leaves-a-receipt-for-a-day.md`
- `term=phone.spool._.choice._.md` — where it sits

## .reason

see `term=phone.text.receipt._.choice.reason.md`.

---

written by human + beaver 🦫
