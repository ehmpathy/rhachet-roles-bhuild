# seed S008: the vision and the pull say what ships

source: #601 discussion_r5100111558 (a chain of four), on `1.vision.yield.md:57`, 2026-12-30

## .said

vision stale ?

preship and release should both have a self review step that asks for vision and pull description refresh, to mechanize this enforcement

and we should have a rule that forbids stale visions and stale pulls

stale pulls probably goes into rhachet-roles-ehmpathy, stale visions can be bundled with this release in the behavior

reason is, the vision and the pull is often the summary that folks will lean on in future references of 'what happened here'

## .settled

- the vision, its catalog, its dimensions and its demos are rewritten in place to what ships; no note
  on top
- the pull's description is made true at each head, by the same test
- 6.preship and 7.3.release each gain one self review, `has-fresh-vision-and-pull`; in 7.3.release it
  comes after the approval's asks are met
- `rule.forbid.stale-visions` lands in the behaver role, booted
- the stale-pulls twin goes to rhachet-roles-ehmpathy, filed by the shepherd

## .landed

| where | what |
|---|---|
| route | `1.vision.yield.md`, `case=_`, dimensions and each demo rewritten; case=17, 18 gone; case=20, 21 new |
| templates | `6.preship` and `7.3.release`: the stone step and the guard's self review |
| behaver role | `rule.forbid.stale-visions` (+ `.md.min`), booted |
| roles-ehmpathy | the stale-pulls rule, filed by the shepherd |
