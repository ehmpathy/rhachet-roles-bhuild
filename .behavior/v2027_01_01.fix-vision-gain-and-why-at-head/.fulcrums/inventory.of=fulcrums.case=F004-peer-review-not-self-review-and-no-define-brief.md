---
rework: clean
revoke: two-way
---
# F004: a peer review, not a self-review, grades the two sections; no separate define brief

- **the fork**: issue #871 asks for a brief, a rule, and the guard's self-review to carry the headers. the alternative: one rule (which carries its own definitions and worked pair), and a peer review in each vision guard
- **taken**: the alternative
  - the vision guards' peer reviews name each rule outright (`templates/1.vision.guard.light:168,175`); none globs behaver's rules, so a new rule with no named peer review goes ungraded
  - "plain to a stranger" is the check an author cannot run on their own text: telepath's `rule.forbid.decode-friction` finds the author's step count "always zero"
  - pull 892 grades its `## promise` the same way: a peer review, `requirement-collapse`, in `1.vision.guard.light:178` of its branch
  - each section's definition fits on one template line, and `rule.require.rules-are-clusters` lets a rule keep one worked case, so a separate define brief would restate the rule
- **rework, clean**: a self-review can be added beside the peer review later; a define brief can be ejected from the rule if the rule grows
- **revoke, two-way**: guard lanes and brief files change in any later release
- **confidence, 85%**: a peer review costs one brain call per vision round, where a self-review costs none. if that cost bites, a self-review for presence and order alone is the cheap complement
- **where**: `1.vision.yield.md`, sections `what this builds` and `pushback footnote`
- **verdict**: null
