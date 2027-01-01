# i014 — a taken text leaves a receipt for a day

## .statement

once a laptop answers a text (kept or refused), the grove has a `PhoneTextReceipt` for it for at least 24 hours. at every moment, the grove has the text's spool entry, its receipt, or both, until the receipt is a day old.

## .cases

| case | what is true |
|---|---|
| baseline | a laptop takes a text: its receipt says KEPT, by which laptop, and when |
| boundary | the laptop refuses the text: its receipt says REFUSED, with the reason |
| boundary | the same answer arrives twice: one receipt |
| boundary | the grove reader dies between the receipt and the entry's removal: both exist; the next scan finds the receipt, removes the entry, and never offers it again |
| boundary | the receipt is 23 hours old: it exists |
| boundary | the receipt is a day old and no laptop reaches the grove: it may still exist; a day is a floor, never a cap |

## .why

the sender's out copy learns DELIVERED or REFUSED from a separate mirror. until that mirror lands, or if it is lost, the receipt is the grove's own record that the laptop has the text: a withdraw after the take is refused truthfully, and `phone.text get` says the text was taken rather than a bare QUEUED. a day spans a laptop asleep overnight.

## .governs

- the grove spool
- PhoneTextReceipt

## .relies on

- `i002-a-text-leaves-the-grove-only-once-the-laptop-has-it`
- `i011-a-text-is-seen-whole-or-not-at-all`
- `a004-the-grove-spool-sits-on-a-local-filesystem`
