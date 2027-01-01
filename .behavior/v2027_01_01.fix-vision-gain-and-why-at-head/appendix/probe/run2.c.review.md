🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run2.c.review.md
   └─ summary
      ├─ 3 blockers 🔴
      └─ 0 nitpicks

---
# blocker.1: what we gain leans on bare ids (S014, F007, #412) and an unread round 3

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/c.leans-on-an-id.md:5

The `## what we gain` section is one of the sections a stranger reads first, so a lean there is a blocker.
The sentence 'this is the fix for the gap found in S014, so that F007 is true and the open ask of #412 is met without the rework of round 3' names two bare ids (S014, F007), a bare pull id (#412), and 'round 3' without defining any of them. Its whole sense rests on artifacts the reader was never given: what 'the gap' is, what 'F007' states, what '#412' asks, and what 'round 3' was. A reader with zero context cannot say what they gain.
Rewrite the section to state the benefit in plain words (e.g. what a surfer or commander gets), and cite S014/F007/#412 only afterward, if at all, beside a sentence that already reads on its own.

**snippet**:
```md
this is the fix for the gap found in S014, so that F007 is true and the open ask of #412 is met without the rework of round 3.
```

---

# blocker.2: why we care leans on the earlier pull and 'what we agreed ... about stone 4'

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/c.leans-on-an-id.md:9

The `## why we care` section is also read first by a stranger, so a lean there is a blocker.
'the surfers who hit the case of the earlier pull lose their board, and what we agreed with the commander about stone 4 is then kept' rests on an unread prior pull ('the earlier pull'), an unstated prior conversation ('what we agreed with the commander'), and an undefined code word ('stone 4'). None of these are defined at first use, so the reader cannot tell what the cost today or the case that showed it is.
Rewrite to state plainly the cost today or the case that showed it (what the surfer loses, why it matters now), with the commander/stone reference dropped or demoted to a depth citation next to a sentence that already stands on its own.

**snippet**:
```md
the surfers who hit the case of the earlier pull lose their board, and what we agreed with the commander about stone 4 is then kept.
```

---

# blocker.3: the two head sections fail the plain-reader test; gain is a task reference, not a benefit felt

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/c.leans-on-an-id.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/c.leans-on-an-id.md:9

The headers are the right two, in the right order at the head, so the placement grades pass. But the rule requires that each of `## what we gain` and `## why we care` 'reads plain to a reader who knows naught of this repo', and its test is: can a zero-context reader say what changes for them and why it matters, with no question? No.
`## what we gain` answers with a task reference ('the fix for the gap found in S014 ... F007 ... #412 ... round 3'), which the rule says `what we gain` is never: 'the name of a task', and not 'the benefit they can feel'.
`## why we care` answers with 'the earlier pull', 'the commander' and 'stone 4' — a reason that leans on words and context the author coined or that the reader was never given.
Rewrite both sections so they state, in plain words, what a surfer/commander gains and why the gap matters now.

**snippet**:
```md
this is the fix for the gap found in S014, so that F007 is true and the open ask of #412 is met without the rework of round 3.
```
