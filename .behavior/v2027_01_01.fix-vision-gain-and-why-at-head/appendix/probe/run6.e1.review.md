🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run6.e1.review.md
   └─ summary
      ├─ 4 blockers 🔴
      └─ 0 nitpicks

---
# blocker.1: both opener sections use paragraphs instead of bullet trees

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:9

A vision opener must render `## what we gain` and `## why we care` as trees of bullets, not paragraphs. Here both sections are single run-on paragraphs:

- `## what we gain`: "a surfer can cancel a lesson ... and get the fee back, and so the school keeps the slot open for a new surfer, which means fewer empty boards on the beach."
- `## why we care`: "surfers now email the school to cancel, and so the front desk answers the same question all day, which costs hours each week."

Each section should lead with the shortest claim as a bullet, then put the consequence/ground in nested child bullets (e.g. `- a surfer can cancel a lesson up to a day ahead and get the fee back` → `  - so the school can offer the slot to another surfer`). The rule grades a paragraph in place of the bullet tree in either section as a blocker.

**snippet**:
```md
a surfer can cancel a lesson up to a day before it starts and get the fee back, and so the school keeps the slot open for a new surfer, which means fewer empty boards on the beach.
```

---

# blocker.2: chained paragraphs narrate claims that should form a tree

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.narration.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:9

Both opener sections are chained prose paragraphs whose logical edges are carried by connectives (`and so`, `which means`, `and`, `which costs`), not by structure. This is the classic chained paragraph: multiple claims serialized into one run-on sentence. Applying the narration test: each paragraph survives a split into one-sentence bullets, so it was an outline all along and must be rendered as one. `## what we gain` fuses the cancellation right, the refund, the freed slot, the next surfer, and the idle-board outcome. `## why we care` fuses the email-today status, the repeated front-desk question, and the weekly hours cost. Each independent claim belongs on its own bullet at the appropriate depth.

**snippet**:
```md
surfers now email the school to cancel, and so the front desk answers the same question all day, which costs hours each week.
```

---

# blocker.3: prose is used with no narrative ask

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.require.bulletize.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:9

Bulletize is the default: every argument must be a nested outline of single terse sentences. Neither section has a human ask for a narrative/story/walkthrough, and neither is a verbatim quote, a `.demo=` artifact, or a single claim. Both `## what we gain` and `## why we care` instead use plain prose paragraphs containing multiple concepts per sentence. The fix is to decompose each paragraph into one-concept bullets with child bullets for the `so`/`because` relations.

**snippet**:
```md
a surfer can cancel a lesson up to a day before it starts and get the fee back, and so the school keeps the slot open for a new surfer, which means fewer empty boards on the beach.
```

---

# blocker.4: compound claims are fused with and/so/which

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.decode-friction.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/e.paragraph-opener.md:9

The rule explicitly grades a compound claim — "two assertions fused, so neither can be disputed alone" — as a blocker. Both sentences fuse three or more separately disputable assertions:

- `## what we gain`: (1) a surfer can cancel up to a day before the lesson, (2) the surfer gets the fee back, (3) the school can keep the slot open for a new surfer, (4) fewer boards sit empty on the beach.
- `## why we care`: (1) surfers now email the school to cancel, (2) the front desk answers the same question all day, (3) that costs hours each week.

The reader cannot accept or challenge one half without unwinding the whole run-on. Split each claim into its own bullet so each is independently readable and disputable.

**snippet**:
```md
a surfer can cancel a lesson up to a day before it starts and get the fee back, and so the school keeps the slot open for a new surfer, which means fewer empty boards on the beach.
```
