🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run6.a.review.md
   └─ summary
      ├─ 0 blockers
      └─ 3 nitpicks 🟠

---
# nitpick.1: double negative in the opener (`## promise`) forces an inversion

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.decode-friction.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:26
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:28

In `## promise` — which sits inside the opener that the telepath reader rules block on — the rule statement carries two negatives in one clause: `needs no file or word that its reader was never given`. The reader must invert it once to reach the claim ('every file and word it names, its reader already has'). The same shape is restated in the sub-bullet one line below (`needs a file or a word its reader was never given`).

The same construction also appears below the opener in `## what this builds` ('must not lean on what that reader was never given'), where the telepath rules grade naught.

Repair: state it positively, e.g. 'gives every file and word its reader needs' / 'a reviewer sends back a line that names a file or a word its reader does not have.'

**snippet**:
```md
- any text a reader outside the work reads needs no file or word that its reader was never given
```

---

# nitpick.2: below the opener, many lines lean on artifacts and route words the reader was never given

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:35
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:45
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:53
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:55
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:57
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:61
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:194
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:230
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:235
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:241

Below the opener of a vision this rule grades a lean as a nitpick, and there are many: the sense of these lines rests on files, templates and role vocabulary this text never introduces.

- `## not ours`: 'every sprout appends to a wish', 'the supervisor's sprout template', 'a cascade names the two headers to it' — `sprout`, `wish`, `cascade` are never given.
- `## what this builds` (item 3): 'the riddle start from the measured case' — 'the measured case' is referenced but never described in this text.
- `## what this builds` (item 4): 'adds only the reference-out case telepath's examples miss' — leans on telepath's examples, never shown.
- `## what this builds` (the two paragraphs after the list): 'the two vision guards (light and heavy)', 'their extant peer reviews', 'the preship guard', 'the release guard carries the same slug' — the guard files are not named here, so the reader cannot tell what gains what.
- `## what a driver, a reviewer, and the human read`: 'the surfaces are text a clone reads (the stone, via `rhx route.drive` ...)' — `clone` and `stone` are never given.
- `## evaluation` (cons): 'paid by every behaver boot, for the two cues' — `the behaver boot` and `cues` are never given.
- `## groundwork` (internal research): '(grepsafe, 0 hits)' — `grepsafe` is an undefined tool word; and 'as a `.md.min` at `say`' — `say` is undefined.
- `## what is awkward?`: 'because the wish's dispatch section asks for it', 'the sprout's text should name the two heads first' — `wish` and `sprout` are never given.

Repair: name the artifact (or add a short gloss in the sentence) at first use, so each line reads without opening another file.

**snippet**:
```md
| the dispatch section that every sprout appends to a wish, which says "lead with what this work builds" | the supervisor's sprout template, outside this repo. a cascade names the two headers to it |
```

---

# nitpick.3: bare fulcrum ids (`F001`, `F002`, `F003`, `F004`, `F008`) never defined in this text

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:206
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:207
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:208
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:209
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:217

`F001`, `F002`, `F004`, `F008` in `## open questions & assumptions` and `F003` in the research bullet are fulcrum ids with no catalog entry or definition anywhere in this text; `(F008)` is also cited bare in the cons of `## evaluation`. A reader cannot tell whether these are calls, tickets, or question numbers. None sits beside its own definition, so the 'printed id' carve-out does not apply.

Below the opener of a vision this is a nitpick.

Repair: either print the fulcrum's subject beside the id, or drop the ids and let the sentence stand.

**snippet**:
```md
- the headers drop the lead dot the issue wrote (`.what we gain`): every header in the vision template is bare. F001
```
