# domain.term: crew.directive

term.chosen   = directive
term.kind     = noun
term.boundary = crew
term.synonyms.forbidden:
- purpose
- mandate
- budget-target
- bill

## .what

**the named goal a crew works toward, which decides whose live-brain budget it counts against.**
a directive is recorded per tree on the grove (`~/.crewwork/directives/<tree>.json`) as
`{tree, org, directive|null}`. a crew with no directive counts against its org.

## .the discriminator

| word | names |
|---|---|
| **directive** | the goal that bills the crew to a budget target |
| `grove.purpose` | what a grove exists to run |
| `ask` | one peer input |

## .refs

- `crewwork.directive.sh` — set and get of the record
- `directive.budget.sh` — the bound each directive owns
- `term=crew.stow._.choice._.md` — the act that enforces the bound

## .reason

- `term=crew.directive._.choice.reason.md`

---

written by human + beaver 🦫
