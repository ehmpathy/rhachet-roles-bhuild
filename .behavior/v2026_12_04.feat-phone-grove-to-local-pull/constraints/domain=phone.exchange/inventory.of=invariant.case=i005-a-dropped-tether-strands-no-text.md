# i005 — a dropped tether strands no text

## .statement

when a tether drops, every text spooled for that laptop on that grove is offered again once the tether is back, texts spooled while it was down among them.

## .cases

| case | what is true |
|---|---|
| baseline | the tether drops and returns; each waited text is offered |
| boundary | a text was in flight when the tether dropped: it is offered again (i001 keeps it to one say) |
| boundary | a wake for a new text was lost on the grove: the text is still offered on the next return of the tether |
| boundary | the grove never answers again: its texts wait there, and its sender reads the quiet age (i009) |

## .why

a text stranded by a dropped tether reads QUEUED with a healthy tether beside it, so neither side has a cue to act.

## .governs

- the tether
- the grove spool

## .relies on

- `a003-a-silent-tether-is-detected-within-a-bound`

## .backs

- `g001-a-grove-clone-can-text-a-laptop-seat`
