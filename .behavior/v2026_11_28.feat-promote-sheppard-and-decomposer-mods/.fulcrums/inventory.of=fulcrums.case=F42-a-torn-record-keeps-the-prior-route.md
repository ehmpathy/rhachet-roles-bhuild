# F42 — a torn record keeps the prior route

## .the fork
a crew's passage record has a line that is no json. skip the line and post what the rest says, or post no route and keep the prior read.

## .taken, and why
keep the prior read. the line lost may be the one that passed a stone, so a post from the rest can say "not begun" of a stone that passed.
`roadmap.progress.set` promises that a part read is never posted, and bhrain itself refuses such a record. the pull is a read of its own,
so it still posts: the crew's `review-owed` is not lost to its torn line.

the source mod skipped the line. one of its unit cases had such a line in its record, and that line moved to a case of its own.

## .rework
clean: one function, `asPassageEntry`.

## .revoke
two-way.

## .confidence
85%. a crew mid-rebase now shows its prior stone until the record is whole, and each pulse names the line.

## .where
`src/domain.roles/shepherd/skills/roadmap.progress.set.{js,sh}`

## .verdict
open.
