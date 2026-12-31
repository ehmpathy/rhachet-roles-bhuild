# domain.term: shipgate

term.chosen   = shipgate
term.kind     = noun
term.boundary = delivery
term.synonyms.forbidden:
- release gate
- final gate
- sign-off

## .what

the one point where a shippable pull waits for the sponsor's word to release it to users. the sponsor
alone opens it, after the shepherd's first pass. each task has one; a surbehavior has none
of its own, since it ships as its tasks.

its peer is `shippable` (`term=roadmap.shippable`): the status a task has while it stands here.

## .refs

- src/domain.roles/shepherd/briefs/roadmap/define.shippable-and-shipgate.md
- src/domain.roles/shepherd/briefs/clearance/decision/rule.require.shepherd-approves-each-subbehavior-up-to-the-shipgate.md

## .reason

- `term=delivery.shipgate._.choice.reason.md`
