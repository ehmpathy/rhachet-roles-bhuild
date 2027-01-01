🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run3.a1.review.md
   └─ summary
      ├─ 0 blockers
      └─ 2 nitpicks 🟠

---
# nitpick.1: Coined/internal terms below the head lean on implicit background

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:24
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:44
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:46
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:153
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:157
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:158
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:159
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:160
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:161
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:162
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:163
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:181
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:183
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:187
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:189
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:203
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:206
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:219
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:230

Below `## what we gain`, `## why we care`, and `## promise`, the rule permits citations but still grades a lean as a nitpick. This vision body repeatedly uses terms the reader was never given and could not decode without another file: `critipath` / `alterpath` in the experiences table, `booted cue` / `behaver boot`, `sprout` / `cascade`, `verdicted`, `fulcrum`, `peer floor`, `blueprint` / `brief tree`, `grepsafe`, etc. Under `rule.forbid.implicit-background` these are the same shape as 'terms the reader was never told'; the grade is nitpick only because they sit below the head sections. Rewrite them in plain words or define them at first use.

**snippet**:
```md
  - a review reply, a pull comment, a report, or a dispatched task passes through no guard, so there `implicit-background` is a booted cue alone
```

---

# nitpick.2: Bare ids and labels used before their plain definition

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:25
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:52
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:110
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:128
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:182
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:202

Below the head sections, the vision drops bare identifiers before giving the reader a plain gloss: `case=3` at line 110 is undefined until the later experiences table; `F008` at line 182 is undefined until the open-questions list; `#871` at line 202 is not explained until groundwork; `bhuild #875 (pull 892)` at line 25 and `892's ## promise` at line 52 are unglossed; `[better]` / `[urgent]` at line 128 are labels the reader has not been told. Under `rule.forbid.implicit-background`, a bare id at first use is a lean; because these are below the head sections the grade is nitpick, not blocker. Add a short plain gloss at first use.

**snippet**:
```md
**a sharp sample: what a peer reviewer emits on the pull text of case=3**
```
