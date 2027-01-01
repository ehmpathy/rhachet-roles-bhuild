# i013 — the supervisor owns the forest

## .statement

the forest (which groves a laptop tends, and how each is reached) has one owner, the supervisor. the phone learns the forest only from what the supervisor reports, and never changes it.

## .cases

| case | what is true |
|---|---|
| baseline | the phone asks the supervisor which groves are in the forest and which answer |
| boundary | the supervisor adds or removes a grove: the phone learns of it from the supervisor |
| boundary | the supervisor changes how a grove is reached (a new host, a new port): the phone's next tether uses the new reach |
| boundary | the supervisor cannot report the forest: the phone keeps the tethers it has and says why it cannot change them |

## .why

two readers of one registry drift: the phone would dial a grove by a reach the supervisor already retired, or miss a grove the supervisor just woke. one owner keeps one answer to "which groves, and how to reach them".

## .governs

- the forest

## .backs

- `i012-each-live-grove-in-the-forest-has-one-tether`
