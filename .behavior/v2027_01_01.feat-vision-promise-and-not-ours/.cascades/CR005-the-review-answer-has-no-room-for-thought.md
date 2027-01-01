---
from: self
repo: ehmpathy/rhachet-roles-bhrain
task: ehmpathy/rhachet-roles-bhrain#972
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. it names no private fact.

the answer a review lane asks of a brain has a shape with no room for thought before the verdict.

## the numbers

- the shape of the answer is `{ done, blockers, nitpicks }`, with `done` first. the brain answers as json, so a host that does not think writes the verdict at once
- ci, on one run of the promise lane suite: host PrimaLabs, 17 output tokens on a lane that must name the loyalty badge, 19 on a lane that must name a dropped word. both answered with no blocker
- a box, on twenty runs of the same two lanes: host ModelRun, 1,106 to 3,901 output tokens, and one run of 12,578. the lanes named their blocker in 19 of 20 runs
- the tier `openrouter/deepseek/flash` names no one host or version: each machine picks the newest line and the cheapest host that qualifies, and skips for 7 days a host that broke a json ask. two machines may ask two different hosts

## the gap

- a rule cannot draw out thought: the answer has no field before the verdict, and a json answer takes no text before it. a line per promise word, asked in a rule, has nowhere to go
- an `effort` is not sent on a review ask, so a host that can think is not asked to. in bhrain 0.46.0, `getOneReviewAnswerOfBrain.js:54` asks with `schema: { output: schemaOfReviewOutput }` and names no `effort`

## a small idea, to be skepticized

- the schema of the answer gets a first field for thought (a line per rule and per target part), so the verdict follows the look
- or the review asks with an `effort` budget, to a host that lists thought
- either repair serves every review lane, not the promise lanes alone

## why it is not done here

the schema and the ask live in `rhachet-roles-bhrain`. this pull changes the rules that a lane reads, and a rule cannot add a field to an answer.
