🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.review.md
   └─ summary
      ├─ 2 blockers 🔴
      └─ 0 nitpicks

---
# blocker.1: Coined internal code words used undefined at first use in a vision

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:7
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:23
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:24
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:157
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:161
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:181
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:207
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:219
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:224
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:230

rule.forbid.implicit-background grades 'a bare id or code word, undefined at first use' as a blocker, and it explicitly puts 'a vision' in the set of texts it governs. This vision relies throughout on coined terms that a reader with zero context cannot decode, and it never defines them:

- `booted cue` (and `no gate`) — 'carry the same rule as a booted cue, with no gate' / 'a booted cue alone' / 'both rules still bind it as booted cues'. A reader outside the repo has no idea what a 'booted cue' or a 'gate' is.
- `sprout` and `cascade` — 'every sprout appends to a wish', 'the supervisor's sprout template', 'a cascade names the two headers to it', 'the sprout's text should name the two heads first'. Both are pure coinages.
- `critipath` / `alterpath` — the entire 'feel × care' column of the experiences table: 'happy × critipath', 'sharp × alterpath'. These are opaque classification words, never defined.
- `fulcrum` — 'recorded as a fulcrum', 'each fulcrum above'. The methodology word is never glossed.
- `grepsafe` — '(grepsafe, 0 hits)'.
- `say` as a mechanism — 'ship as a `.md.min` at `say`'.
- `guard` / `slug` used as bare terms ('the preship guard', 'the release guard carries the same slug') compound the same problem.

Each of these is a code word undefined at first use, graded blocker. The text must either define the term at first use or drop it in favor of plain words (e.g. 'a rule that ships in the boot prompt, enforced by no gate' instead of 'a booted cue').

**snippet**:
```md
| 1 | a driver writes a vision; the template hands it the two heads first | happy × critipath |
```

---

# blocker.2: Sentences whose sense rests on unread pulls, issues, other repos, or companion files

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:25
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:70
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:153
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:213
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:214
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:215
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:235
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:237

rule.forbid.implicit-background grades 'a sentence whose sense rests on a file, a route, a stone, a prior conversation, or another pull the reader has not read' as a blocker. This vision repeatedly leans on artifacts the reader has not opened:

- `bhuild #875 (pull 892)` — the 'not ours' row does not say why `## promise`/`## not ours` are someone else's; it defers to pull 892. To understand the row the reader must open that pull.
- `pull 892 (bhuild #875), open, not merged: its templates/1.vision.stone adds ...` — the entire external-research bullet describes what another pull does; the sense rests on that unread pull.
- `bhuild issue #871 (read via rhx radio.task.pull --exid 871)`, `bhuild issue #869 (--exid 869)`, `#870` — the groundwork entries point at issues the reader must open to follow.
- `rhachet-roles-bhrain 0.46.0`, 'in the telepath role of ... which this repo enrolls' — sense rests on another repo/version.
- `requirement-collapse, in its 1.vision.guard.light` and the peer-review declaration pointing at `templates/1.vision.guard.light:168` and `892's requirement-collapse` — sense rests on files/lines the reader has not read.
- 'decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`' — the experience decomposition is deferred to companion files rather than stated.

Each is a reference-out that substitutes for the point; the rule requires the point to be stated first, with any artifact named only as a citation after a self-standing sentence.

**snippet**:
```md
- pull 892 (bhuild #875), open, not merged: its `templates/1.vision.stone` adds `## promise` and `## not ours` right after `specifically,`. our two sections go between `specifically,` and `## promise`
```
