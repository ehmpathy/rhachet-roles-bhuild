# i012 — each live grove in the forest has one tether

## .statement

a laptop has a tether to each grove in its forest that answers, and to no other grove. a grove's tether follows its place in the forest, never how recently anyone texted.

## .cases

| case | what is true |
|---|---|
| baseline | three groves in the forest, all answer: three tethers |
| boundary | a grove joins the forest: it gets a tether |
| boundary | a grove leaves the forest (pruned, felled): its tether closes |
| boundary | a grove in the forest does not answer: no tether yet; it gets one the moment it answers |
| boundary | a grove in the forest, no text for a month: its tether is still open, so a crew there can text the director cold |
| boundary | a grove outside the forest: no tether, however often it is texted |

## .why

a tether tied to recent talk strands a crew that writes cold; a tether to a grove outside the forest spends the laptop's and the grove's resources on a grove its operator no longer tends.

## .governs

- the exchange
- the forest

## .relies on

- `i013-the-supervisor-owns-the-forest`
- `a001-the-laptop-reaches-each-grove-by-outbound-ssh`

## .backs

- `g001-a-grove-clone-can-text-a-laptop-seat`
