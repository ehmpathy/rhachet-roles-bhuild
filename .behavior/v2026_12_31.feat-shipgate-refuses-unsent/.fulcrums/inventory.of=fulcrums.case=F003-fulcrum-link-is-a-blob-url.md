---
rework: clean
revoke: two-way
confidence: 88%
verdict: upheld by the shepherd of rhachet-briefs-ehmpathy#16, way b, as a reference link
---
# F003: a fulcrum link is a blob url at the head sha

## the fork

#876 shows `[F012](<link>)` and leaves the form unset.

- **a. a path from the repo root**: in a pull body, github resolves a relative link against the pull's own url, so it opens a 404
- **b. a blob url at the head sha**: opens the file as it stands on the pull, and outlives a squash merge
- **c. a blob url at the head sha**: never moves, but goes stale after the next push, and the judge would refuse a line a reviewer cannot tell is stale

## taken: b

it opens, and the judge matches the line by its fulcrum name and confidence alone, never by its url, so a branch rename does not refuse it.

## rework: clean

the url is built in one place.

## revoke: two-way

## confidence: 88%, why not higher

the relative-link behavior in pull bodies is from experience, not re-tested in this route. execution confirms it on the first real pull.

## where

the section render in `flagged?`.

## verdict

upheld, way b. by the line width rule the table carries `[F012]`, and `[F012]: <url>` sits alone on its own line under it, so no cell carries a long url.
