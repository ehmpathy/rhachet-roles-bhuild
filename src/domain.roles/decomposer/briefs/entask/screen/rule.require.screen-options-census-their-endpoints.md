# rule.require.screen-options-census-their-endpoints

> **a blueprint whose tasktree has a frontend task ships with visual options for each screen that
> task builds, and a census of the endpoints each option needs, checked against the blueprint's
> reads. no endpoint may surface for the first time in the frontend crew's tree.**

## .what the options are for

option visuals prove the endpoints, not the design. each option is a likely shape of the screen.
the frontend crew owns the final design. the decomposer owns the reads that design will need, before
the backend tasks ship.

## .why

- an endpoint found at frontend build time is a new backend pull, review, and release, laid on the
  critical path after every backend task in the tasktree has shipped
- one option hides the fields its peers need. two or three options, drawn apart on purpose, reveal
  what any likely design asks of the data
- the census turns "the screen can be built" from a hope into a checked list

## .the census

one table per screen, one entry per datum an option shows:

| datum | options that show it | the read that supplies it | in the blueprint? |
|---|---|---|---|
| e.g. the pack balance now | A, B, C, D | `getOnePackSummary.balance` | ✅ |
| e.g. lessons used by day, 14 days | A, C | the pack events, with date and amount | ✅ derived on the client |
| e.g. a per-lesson wave score | A | — | ❌ gap → add, or mark the datum outlier |

then sort every entry:

| the entry | verdict |
|---|---|
| shown by most options, read supplied | baseline: it ships |
| shown by most options, no read | 🔴 gap: add the read to the blueprint before the tasktree is approved |
| shown by one outlier option | cut it from the baseline; the frontend crew may ask later |

## .one root catalog of screens

the screens and their options meet in one root page, `appendix/catalog.of=screen._.html`:

- every screen with options, one card each: what the person does there, its census verdict (gaps open
  or closed)
- the flow between screens: which action on one screen opens the next
- a thumbnail of each option: a live preview of the option page, scaled into a link, so a reviewer
  compares the options at a glance before a click
- nested links: each card opens that screen's options and its census

the steps: `howto.draw-screen-options-and-census-their-endpoints`.

a reviewer sees all screens and how they connect in one place, then clicks into any one.

## .simplify, then generalize

- **simplify**: build only what most options need. a field one option shows is no reason for an
  endpoint
- **generalize**: shape each read as the domain fact, never as one widget's figure. a list of pack
  events with date, kind, and amount serves a chart, a statement, a run-out estimate, and a parts
  breakdown alike. four widget-shaped endpoints would serve one design each
- the test of a good baseline: could each option be built from it with client-side math alone?

## .the test

> **"for each datum on each option, name the read that supplies it."**

- every entry named, or cut as an outlier → conforms
- a common datum with no read → the blueprint is not done

## .the worked case

the prepaid lesson packs of sandpine, a surf school: five options drawn for the pack-balance
screen. the sponsor named one closest and left the design to the frontend crew. the census ran
against the blueprint before the roadmap was approved.

## .enforcement

- a frontend task in the tasktree with no options drawn for its screens = **blocker**
- options drawn with no census against the blueprint = **blocker**
- screens with options but no root catalog that links them = **nitpick**
- a root catalog whose cards show no thumbnail of each option = **nitpick**
- a common datum with no read, the tasktree still approved = **blocker**
- a read shaped for one option's widget where a domain-fact read serves = **nitpick**
- an endpoint built for an outlier datum = **nitpick**

## .see also

- `rule.forbid.endpoints-found-at-frontend-build` — the forbid peer: the shapes that let a surprise endpoint through
- `rule.require.every-task-earns-its-place`: an endpoint for one outlier option fails it too
- `howto.decompose-into-a-tasktree`: the census runs before the tasktree is drawn
