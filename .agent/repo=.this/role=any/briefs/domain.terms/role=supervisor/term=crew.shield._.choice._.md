# domain.term: crew.shield

term.chosen   = shield
term.kind     = noun
term.boundary = crew
term.synonyms.forbidden:
- guard
- exemption
- immunity
- lock

## .what

**a fact about a seat that bars a stow from a stop of that seat.** the shields are:

| shield | the fact |
|---|---|
| 👀 eyes | a human set it, and the crew is shown live on the grove of its human |
| 🔥 fire | the tree is bound to an open init.fire route |
| ⚡ urgent | derived: due within one hour and not done |
| turn in flight | the session reports `status: busy` |

a star (sponsored) alone does not shield.

## .the discriminator

| word | names |
|---|---|
| **shield** | a fact that bars a stow |
| `route guard` | a gate on a stone of a route |
| lock | a mutual wait on a file |

## .refs

- `stowwork.mjs` — `getShieldOf` reads the facts
- `eco.priority get --flags eyes,fire,urgent` — the source of the first three
- `term=crew.stow._.choice._.md`

## .reason

- `term=crew.shield._.choice.reason.md`

---

written by human + beaver 🦫
