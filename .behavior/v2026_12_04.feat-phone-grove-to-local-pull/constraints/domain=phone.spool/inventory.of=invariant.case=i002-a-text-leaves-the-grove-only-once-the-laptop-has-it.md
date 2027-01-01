# i002 — a text leaves the grove only once the laptop has it

## .statement

a text spooled on a grove for a laptop is removed from the grove only after the laptop has a durable copy of it, or has given it a final answer (a refusal).

## .cases

| case | what is true |
|---|---|
| baseline | the laptop keeps the text, then the grove drops its copy |
| boundary | the laptop keeps the text, and the tether drops before the grove hears: the grove still has it, and offers it again |
| boundary | the laptop refuses the text (no such seat): the refusal is final, so the grove may drop its copy |
| boundary | the laptop sleeps for a week: the text waits on the grove the whole week |

## .why

a text dropped before the laptop has it is lost with no trace on either side, and the sender reads QUEUED forever.

## .governs

- the grove spool
- `PhoneText`

## .relies on

- `a002-the-sock-contract-ships-as-its-briefs-say` — the laptop's durable copy is the sock's kept event

## .backs

- `g001-a-grove-clone-can-text-a-laptop-seat`
