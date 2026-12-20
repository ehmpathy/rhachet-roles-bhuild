# i006 — a read text cannot be withdrawn

## .statement

a sender may withdraw a spooled text only while no laptop has read it. once read, a withdraw is refused and names the laptop that read it.

## .cases

| case | what is true |
|---|---|
| baseline | a text not yet read: the withdraw succeeds, and the text never lands |
| boundary | a text read and not yet said: the withdraw is refused |
| boundary | the withdraw and the read race: exactly one wins, and the sender is told which |

## .why

a withdraw that reports success for a text the director then hears is a lie to the sender, who believes the words were taken back.

## .governs

- `PhoneText`
- the grove spool
