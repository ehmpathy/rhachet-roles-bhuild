# domain.term: crew.stow

term.chosen   = stow
term.kind     = verb
term.boundary = crew
term.synonyms.forbidden:
- freeze
- suspend
- park
- evict
- hibernate

## .what

**close a seat's live process while its session survives on disk, so the grove sheds the brain
and the seat can come back.** a stow ends the claude process and the tmux session of one seat. the
session id stays in the duct record, so `crew.resume` reopens the same conversation.

## .the discriminator — against its neighbours

| act | the process | the context | the way back |
|---|---|---|---|
| `fell` | ended | lost | `boot` |
| **`stow`** | **ended** | **kept on disk** | **`resume`** |
| `park` | alive | kept | none owed |

⇒ a stow differs from a fell on **what survives**, and from a park on **whether the process still
bills a live brain**.

## .refs

- `crewwork.stow.sh` — the sweep and the by-hand narrow
- `stowwork.mjs` — the pure choice of which seats close
- `term=crew.resume._.choice._.md` — the inverse act
- `term=crew.shield._.choice._.md` — what a stow must spare

## .reason

- `term=crew.stow._.choice.reason.md`

---

written by human + beaver 🦫
