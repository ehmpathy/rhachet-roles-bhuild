🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run2.a1.review.md
   └─ summary
      ├─ 0 blockers
      └─ 2 nitpicks 🟠

---
# nitpick.1: Body leans on internal artifacts and role names below the head sections

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:23-26
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:32-42
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:44-46
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:50
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:52
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:70
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:74
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:86
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:89-107
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:110
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:145
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:147
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:153
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:157-163
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:173-189
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:195-206
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:213-224
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:228-230
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:234-238

The vision's protected head sections (`## what we gain`, `## why we care`, `## promise`) are largely plain, but the body below them repeatedly leans on unread internal artifacts, role names, file paths, rule names, command output, and ids that a reader outside the work has not been given. Examples include `bhrain's telepath role`, `behaver`, `sprout`, `supervisor`, `cascade`, `bhuild #875 (pull 892)`, `templates/1.vision.stone`, `templates/6.preship.stone`, `rule.require.gain-and-care-at-head`, `rule.forbid.implicit-background`, `vision guards (light and heavy)`, `preship guard`, `rhx route.drive`, `route.stone.set`, `dimensional-decomposition`, `templates/1.vision.guard.light:168`, `requirement-collapse`, `critipath`, `alterpath`, `fulcrum`, `F001`, `F002`, `F008`, `v0.39.0`, and `rhachet-roles-bhrain 0.46.0`. Per `rule.forbid.implicit-background`, a lean below the named head sections of a vision is a nitpick at most, so these are not blockers, but the body should define these terms at first use or reduce their reliance on internal context so a zero-context reader can follow.

**snippet**:
```md
| a general rule against riddles and undeclared terms in any prose | bhrain's telepath role: `rule.forbid.riddles`, `rule.forbid.decode-friction`. behaver cites them and does not restate them |
| the dispatch section that every sprout appends to a wish, which says "lead with what this work builds" | the supervisor's sprout template, outside this repo. a cascade names the two headers to it |
| `## promise` and `## not ours` in the vision template | bhuild #875 (pull 892). this work places its two sections above them, once 892 is in main |
```

---

# nitpick.2: `## what we gain` includes a limitation, not only a reader benefit

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:7

The third bullet of `## what we gain` says the rule also applies to a review reply, a comment, a report, and a dispatched task, but then adds `with no check that enforces it`. That is an enforcement caveat, not a benefit a reader gets. The rule defines `## what we gain` as answering `what does a reader get? the benefit they can feel`; a caveat about missing enforcement belongs in `## not ours` or `## evaluation` (it is already repeated at line 181).

**snippet**:
```md
- a vision or a pull description that leans on words the reader was never told, such as a task id, a stone name, or "the route", is sent back by a review before a human reads it. a review reply, a comment, a report, and a dispatched task carry the same rule as a written cue, with no check that enforces it
```
