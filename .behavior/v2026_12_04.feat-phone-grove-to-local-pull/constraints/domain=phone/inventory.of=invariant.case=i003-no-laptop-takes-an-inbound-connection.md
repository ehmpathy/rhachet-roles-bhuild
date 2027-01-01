# i003 — no laptop takes an inbound connection

## .statement

a laptop receives texts from groves with no port open to the network. every connection between a laptop and a grove starts on the laptop.

## .cases

| case | what is true |
|---|---|
| baseline | the laptop dials each grove; texts flow back on that tether |
| boundary | the local hand-off on the laptop admits only its own user |
| boundary | a grove that wants to reach a laptop with no tether open cannot; its text waits |

## .why

a laptop moves between networks and sleeps; a port open on it is an attack surface the operator never agreed to, and the bound the commander set.

## .governs

- the laptop
- the exchange

## .relies on

- `a001-the-laptop-reaches-each-grove-by-outbound-ssh`

## .backs

- `g002-a-laptop-opens-no-inbound-port`
