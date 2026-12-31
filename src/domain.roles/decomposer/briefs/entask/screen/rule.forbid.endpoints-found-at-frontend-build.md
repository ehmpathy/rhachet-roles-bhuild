# rule.forbid.endpoints-found-at-frontend-build

> **no endpoint a screen needs may surface for the first time once the frontend crew builds it.**
> every read a likely screen shows is named, and in the blueprint, before the tasktree is approved.

the forbid peer of `rule.require.screen-options-census-their-endpoints`. that rule names the act
(draw options, census each datum). this rule names the shapes that let a surprise endpoint through.

## .why

an endpoint found at frontend build time is a new backend pull, review, and release, laid on the
critical path after every backend task in the tasktree has shipped. the frontend crew waits on it, or
works around it with client math over the wrong read, or with a mock that ships.

## .the forbidden shapes

| 👎 forbidden | 👍 instead |
|---|---|
| a frontend task in the tasktree with no options drawn for its screens | two or three options per screen, drawn apart on purpose |
| one option per screen | two or three; one option hides the fields its peers need |
| options with no census against the blueprint | a census: datum · options that show it · the read · in the blueprint? |
| a common datum with no read, the tasktree approved anyway | add the read to the blueprint and the owner task's `how` before approval |
| a gap left to "the frontend crew will ask" | the gap closed now, or the datum marked outlier and cut |
| a read shaped for one option's widget (a chart series, a run-out figure) | the domain fact (events with date, kind, amount); the client derives the widget |
| an endpoint built for a datum one outlier option shows | cut from the baseline; the frontend crew may ask later |
| options treated as the design | options prove the endpoints; the frontend crew owns the design |
| a screen reached in the flow with no options drawn | every screen the flow reaches, unless another org owns it (a hosted payment page) |
| screens with options, and no root page that links them | `appendix/catalog.of=screen._.html`: the flow, each screen's census, a thumbnail per option |

## .the test

> **"name a datum a likely design of this screen would show that no read in the blueprint supplies."**

- you can name one → the tasktree is not ready; close the gap or cut the datum as an outlier
- you cannot, and the census proves it → conforms

## .the worked case

the prepaid lesson packs of sandpine, a surf school: the census of the pack-balance screen found
five gaps in a blueprint that already passed review (pack uses over a span, pack sources by kind, a
reservation's reserved amount, the pack price before a first use, the amount range). each would
have surfaced in the app crew's tree, after its backend shipped. the census closed them in the
blueprint before the roadmap was approved.

## .enforcement

- a frontend task with no options drawn for its screens = **blocker**
- options with no census = **blocker**
- a tasktree approved with a common datum that has no read = **blocker**
- a widget-shaped read where a domain-fact read serves = **nitpick**
- an endpoint for an outlier datum = **nitpick**
- screens with no root page, or one with no thumbnail per option = **nitpick**

## .see also

- `rule.require.screen-options-census-their-endpoints` — the positive peer: the act that prevents this
- `howto.draw-screen-options-and-census-their-endpoints` — the steps
- `rule.require.every-task-earns-its-place` — an endpoint for one outlier option fails it too
