🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run4.e.review.md
   └─ summary
      ├─ 0 blockers
      └─ 2 nitpicks 🟠

---
# nitpick.1: run-on bullet in `## what we gain` joins two points in one line

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:15

the rule grades a run-on bullet as a nitpick: one bullet, one point, one short line, with the detail/'so'/'because' in a bullet below; a second connective is the cue to split it.

in the `## what we gain` opener of the vision, the child bullet

  "a reply, a comment, a report and a task we send on follow the same rule, but no check reads them"

carries two separate points in one line: (a) those other texts follow the same rule, and (b) no check reads them. it also hangs under the wrong parent ("a text that fails this goes back to its writer"), so the tree does not read as one point with its detail below.

split it into its own bullet and put the "but no check reads them" detail in a child bullet, per the rule's form.

**snippet**:
```md
  - a reply, a comment, a report and a task we send on follow the same rule, but no check reads them
```

---

# nitpick.2: below-opener passages rest their sense on unread pulls/issues/rules (nitpick grade in a vision)

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:43
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md

in a vision, `rule.forbid.implicit-background` binds as a blocker only in the sections a stranger reads first (`## what we gain`, `## why we care`, `## promise`); below them, a lean on an unread artifact is a nitpick at most.

below the opener, several lines have their sense rest on artifacts the reader was never given:

- the `## not ours` row leans on unread pull 892 and issue #875: "once 892 is in main" / "bhuild #875 (pull 892)"
- "the extant shape of their `dimensional-decomposition` peer review at `templates/1.vision.guard.light:168`, and of 892's `requirement-collapse`" leans on pull 892 and a file:line the reader has not opened
- "`rule.require.rules-are-clusters` lets a rule carry its one worked case" and "telepath's `rule.forbid.decode-friction` finds an author's own step count 'always zero'" state the content of unread rule files
- the pushback footnote leans on pull 892 grading `## promise` by `requirement-collapse`, and on "the measured case in #871"

give each its sense in plain words inside the vision (cite the pull/issue/rule after, for depth) so the below-opener record also stands on its own.

**snippet**:
```md
| `## promise` and `## not ours` in the vision template | bhuild #875 (pull 892). this work places its two sections above them, once 892 is in main |
```
