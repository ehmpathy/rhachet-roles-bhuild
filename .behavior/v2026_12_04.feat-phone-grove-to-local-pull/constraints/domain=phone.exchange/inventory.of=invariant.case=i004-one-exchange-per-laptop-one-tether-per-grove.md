# i004 — one exchange per laptop, one tether per grove

## .statement

a laptop has at most one exchange, and that exchange has at most one tether to each grove. the count of tethers never grows with the count of trees.

## .cases

| case | what is true |
|---|---|
| baseline | one exchange; one tether per live grove in the forest |
| boundary | a second start of the exchange: still one exchange |
| boundary | a reconcile asks for a tether already open: the open tether is reused |
| boundary | ten trees on one grove: one tether to that grove |

## .why

a second exchange doubles every tether and every delivery attempt; a tether per tree grows the grove's load with trees × laptops and meets the grove's session cap.

## .governs

- the exchange
- the tether

## .backs

- `g001-a-grove-clone-can-text-a-laptop-seat`
