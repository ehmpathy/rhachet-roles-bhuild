# inventory.of=constraint — route feat-phone-grove-to-local-pull

the constraints this route declares, one dir per domain. each domain's `inventory.of=$kind._.md` is its index; each entry is one file. ids are unique across every domain.

## .axes

- `domain` = `phone` · `phone.text` · `phone.spool` · `phone.exchange` · `git.forest`
- `kind` = `invariant` · `assumption` · `guarantee`

## .census

| domain | invariants | assumptions | guarantees |
|---|---|---|---|
| phone | i003 | — | g002 |
| phone.text | i001, i006, i007, i008 | a005 | g001 |
| phone.spool | i002, i011, i014 | a004 | — |
| phone.exchange | i004, i005, i009, i010, i012 | a001, a002, a003 | — |
| git.forest | i013 | — | — |

14 invariants · 5 assumptions · 2 guarantees. an empty cell is a domain with no constraint of that kind, never a gap left open.

## .the vision's contract ids

the vision's contract table names its entries `i1`–`i15`. this inventory gives each constraint one id, and merges two vision entries that say one constraint (the vision's i8 and i9 are both `i008`).

| vision | inventory |
|---|---|
| i1 | i001 |
| i2 | i002 |
| i3 | i003 |
| i4 | i004 |
| i5 | i005 |
| i6 | i006 |
| i7 | i007 |
| i8, i9 | i008 |
| i10 | i009 |
| i11 | i010 |
| i12 | i011 |
| i13 | i012 |
| i14 | i013 |
| i15 | i014 |

## .who owns `git.forest`

the supervisor role. this route declares `i013` there because the phone's correctness rests on it; the entry moves to the supervisor's own inventory when that inventory exists.
