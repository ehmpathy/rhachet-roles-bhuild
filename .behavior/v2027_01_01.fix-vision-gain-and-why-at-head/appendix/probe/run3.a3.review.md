🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run3.a3.review.md
   └─ summary
      ├─ 0 blockers
      └─ 3 nitpicks 🟠

---
# nitpick.1: experience section points at unopened files instead of stating the point

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:153

The whole sentence that opens `## the experiences` is a pointer: "decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`." Its sense rests on two files the reader has not read; there is no self-standing clause before the citation, so it is not a citation-for-depth beside a sentence that already reads on its own.

This is below the head sections of a vision, so the grade is nitpick, not blocker. Fix: give the plain sentence first (e.g. "each case below was walked through and passes"), then the file citations after it for depth.

**snippet**:
```md
decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`.
```

---

# nitpick.2: bare experience-path code words in the case table

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:157
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:158
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:159
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:160
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:161
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:162
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:163

The `feel × care` column uses `critipath` and `alterpath` with no definition at first use anywhere in the text. A reader with zero context reads "sharp × critipath" and cannot say what the second word means; the table only labels the column "feel × care", which glosses `happy`/`sharp` but not the path word.

Below the head sections of a vision, so this grades as nitpick. Fix: define the path word once at first use (or drop the column, since the plain "experience" column already carries the case).

**snippet**:
```md
| 1 | a driver writes a vision; the template hands it the two heads first | happy × critipath |
```

---

# nitpick.3: `say` used as an undefined location code word

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:224

Groundwork states the two new rules "ship as a `.md.min` at `say`" with no gloss for what `say` is. A reader outside the work cannot tell whether `say` is a directory, a brief level, or a command; the sentence's sense rests on a convention the reader was never given.

Below the head sections of a vision, so this grades as nitpick. Fix: name what `say` is (e.g. "in the say-level brief folder") or drop the word and keep the plain statement.

**snippet**:
```md
- the behaver boot has a token budget clamp (`howto.keep-a-boot-under-budget`). the two new rules ship as a `.md.min` at `say`, beside their full `.md`, as their peer `rule.forbid.stale-visions` does
```
