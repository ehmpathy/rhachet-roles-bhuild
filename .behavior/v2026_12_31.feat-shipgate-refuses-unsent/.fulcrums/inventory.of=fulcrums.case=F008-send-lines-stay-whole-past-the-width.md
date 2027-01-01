---
rework: clean
revoke: two-way
confidence: 75%
verdict: null
---
# the send lines of `dispatched?` stay one whole line each, though a real route's path runs past 100 columns

## the fork

`dispatched?` prints one `rhx radio.task.push --from <path>` line per unsent cascade. the path has the route's
name and the cascade's slug, so on a real route a line runs to about 150 columns. the order is that no output line
passes 100 columns. the lines can be:

- a. left whole, one per branch, so a driver copies each and runs it
- b. wrapped at 100 columns with a backslash, so no line passes the width

## taken

a. a wrap makes the paste of a line two steps, and the gutter of the tree stands in the way of a multi-line paste
anyway. the width order is about prose; a command that must run whole is not prose.

## rework, why

clean: one branch of `getShipVerdict.ts` and its layout clamp.

## revoke, why

two-way: the output is read by a driver at the moment, and no record keeps it.

## confidence, why low

75%: the order says "no output line", with no exception named for a command. the layout clamp proves the width of a
fixture whose names are short, and does not reach a real route's line.

## where

`src/domain.operations/route/ship/getShipVerdict.ts`, `judgeDispatched`; the real run is pasted in
`review/self/for.5.3.verification._.has-critical-paths-frictionless.md`.
