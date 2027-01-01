# i008 — every text ends in a status its sender can read

## .statement

each text the sender can see is QUEUED with its reason, or settled once as DELIVERED, REFUSED, WITHDRAWN, or FAULTED. a REFUSED or FAULTED text names its cause and the fix.

## .cases

| case | what is true |
|---|---|
| baseline | a text lands: the sender reads DELIVERED |
| boundary | the seat is absent on the laptop: the sender reads REFUSED, with the seats that exist |
| boundary | the receiver's tree cannot take texts at all (a gap the sender cannot fix): REFUSED at once, with the cure, never QUEUED for good |
| boundary | a text is answered twice (a repeat offer): its status settles once |

## .why

a sender who cannot read why a text did not land re-sends, pings the director by other means, or waits forever.

## .governs

- `PhoneText`

## .relies on

- `a005-each-receiver-tree-has-a-live-actor-with-the-dispatcher-role`

## .backs

- `g001-a-grove-clone-can-text-a-laptop-seat`
