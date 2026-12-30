# seed S013: not always a human approves

source: #601 discussion_r5101051279 and its reply r5101057941, on `7.3.release.stone:1`, 2026-12-30

## .said

dont assume that humans will approve these forever

'once it has been approved' is fine

## .settled

- 7.3.release opens "release the pull, once it has been approved."
- 6.preship: a reviewer reads the pull; it is approved first; a grant that is not yours to give
  halts `--as blocked`
- 7.1.reflect: each ask is read with the pull first
- the words change, not the gate: a driver never approves its own pull, and a story of what a human
  does today may keep its human

## .landed

| where | what |
|---|---|
| templates | `7.3.release.stone` line 1; `6.preship.stone` why, cure, done line; `7.1.reflect.stone`; the two checkpoints |
| test | `templates.tail` case9: no tail stone or guard names who approves |
| route | vision, catalog c5, c9, c13, c34, c45, c49; case=5, 10, 12, 16 |
