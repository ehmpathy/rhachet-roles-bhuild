🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run2.a2.review.md
   └─ summary
      ├─ 1 blocker 🔴
      └─ 7 nitpicks 🟠

---
# blocker.1: `## what we gain` leans on unglossed internal code words (stone, route, written cue)

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:7

`## what we gain` is one of the sections a stranger reads first, so rule.forbid.implicit-background binds there as a blocker ("a vision: the sections a stranger reads first: `## what we gain`, `## why we care`, and `## promise`").

The third bullet names three words the reader was never told and never defines them:
- "a stone name" — a route artifact; a reader with zero context has no idea what a stone is
- "the route" — the same
- "a written cue" — behaver's own enforcement vocabulary (booted cue / written cue), meaningless outside the repo

That the sentence is *about* opaque words does not cure the lean: the reader still cannot follow what a stone name, the route, or a written cue is, so the sentence's sense rests on artifacts the reader has not read. This is exactly the forbidden shape in `.the forbidden shapes`: "a sentence whose sense rests on a file, a route, a stone ... a bare task id or code word, undefined at first use".

Fix: say the same thing in words a stranger owns — e.g. "a step name, an internal shorthand, or a pointer to another file" — and gloss any repo word that must stay.

**snippet**:
```md
- a vision or a pull description that leans on words the reader was never told, such as a task id, a stone name, or "the route", is sent back by a review before a human reads it. a review reply, a comment, a report, and a dispatched task carry the same rule as a written cue, with no check that enforces it
```

---

# nitpick.1: `## what we gain` spends a sentence on enforcement mechanics, not the benefit

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:7

rule.require.gain-and-care-at-head says `## what we gain` answers "what does a reader get? the benefit they can feel" and "is never a list of parts built, or the name of a task".

The second sentence of the third bullet — "a review reply, a comment, a report, and a dispatched task carry the same rule as a written cue, with no check that enforces it" — is rule mechanics and enforcement status, not a benefit the reader can feel. It is also the vehicle for the unglossed jargon flagged above.

Fix: keep `## what we gain` to the benefit (bad text is sent back before a human reads it) and move the enforcement note to a lower section (e.g. `## what this builds` or `## evaluation`).

**snippet**:
```md
- a vision or a pull description that leans on words the reader was never told, such as a task id, a stone name, or "the route", is sent back by a review before a human reads it. a review reply, a comment, a report, and a dispatched task carry the same rule as a written cue, with no check that enforces it
```

---

# nitpick.2: `## what this builds` cites template paths, rule slugs, and guard names with no gloss

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:32
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:33
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:34
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:36
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:37
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:40
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:41
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:42
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:44
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:46

Below the head sections, a lean on unread artifacts is a nitpick (per `.how strict, by text`), but the leans are still worth counting. `## what this builds` names, with no plain gloss anywhere in the text: `templates/1.vision.stone`, `templates/6.preship.stone`, `rule.require.gain-and-care-at-head`, `rule.forbid.implicit-background`, `1.vision.experience.case=_.md`, "the two vision guards (light and heavy)", "their extant peer reviews", `has-fresh-vision-and-pull`, "the preship guard", "the release guard", "the same slug", `rule.forbid.riddles`, "telepath's".

Fix: at first use add a short gloss ("the vision template", "the rule that requires the two heads"), or group the raw identifiers in an evidence block beneath a sentence that stands on its own.

**snippet**:
```md
1. **the vision stone** (`templates/1.vision.stone`) opens with `## what we gain` and `## why we care`, each with one line that says what belongs there. they sit above `## promise`
```

---

# nitpick.3: `## not ours` leans on unglossed role, template, and pull references

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:23
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:24
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:25

The `## not ours` table's rows rest their sense on names a reader outside the repo was never given: "bhrain's telepath role", "behaver", "the supervisor's sprout template", "a cascade", "bhuild #875 (pull 892)", "once 892 is in main". A stranger cannot tell what a telepath role, a sprout, a cascade, or 892 is.

Fix: gloss each at first use (e.g. "the separate role that owns the general rule against riddles", "an open change that adds the two later sections"), or cite the identifiers after a sentence that stands on its own.

**snippet**:
```md
| a general rule against riddles and undeclared terms in any prose | bhrain's telepath role: `rule.forbid.riddles`, `rule.forbid.decode-friction`. behaver cites them and does not restate them |
```

---

# nitpick.4: Bare fulcrum ids (F001, F002, F004, F008, F003) and the word "fulcrum" are never defined

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:195
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:196
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:197
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:198
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:206

`## open questions & assumptions` says assumptions are "recorded as a fulcrum" and then tags each bullet with a bare id — F001, F002, F004, F008, and later F003 in the questions list — with no definition or catalog in this text. These are bare code words undefined at first use (nitpick below the head sections per `.how strict, by text`).

Fix: define "fulcrum" once in plain words (a recorded, reversible assumption), and pair each id with the assumption it names (e.g. "F001: the dot is dropped") or drop the ids.

**snippet**:
```md
assumptions, each a best guess with a clean rework, recorded as a fulcrum:
```

---

# nitpick.5: `## the experiences` and the sample heading lean on unread files and an unplaced `case=3`

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:110
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:153

`## the experiences` says the decomposition lives in `1.vision.experience.dimensions.md` and every cell is verdicted in `1.vision.experience.case=_.md` — the sentence's sense rests on files the reader has not opened (nitpick at this depth).

Likewise "**a sharp sample: what a peer reviewer emits on the pull text of case=3**" uses `case=3` before its catalog row appears; `.not a defect` only excuses "an id beside its own definition in the same text", which is not the case here.

Fix: state the table in the sentence and cite the files after it for depth; name the case by its experience ("the pull that names a step and an id") or move the row beside it.

**snippet**:
```md
decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`.
```

---

# nitpick.6: `## groundwork` leans on unglossed internal tooling and file/package references

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:213
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:214
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:215
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:219
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:220
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:221
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:222
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:223
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:224

`## groundwork` cites `rhx radio.task.pull --exid 871`, `--exid 869`, `src/`, "grepsafe", `templates/6.preship.stone:16`, the `.agent/repo=bhrain/role=telepath/...` path, "bhrain is a peer dependency here at `>=0.39.0` (`package.json:80`)", "the peer floor", `1.vision.guard.light` / `.heavy`, "their self-review slugs", "the behaver boot", "a token budget clamp (`howto.keep-a-boot-under-budget`)", "a `.md.min` at `say`", `rule.forbid.stale-visions` — none glossed. These are evidence citations (nitpick depth), but a reader following the argument has to know what a behaver boot, a peer floor, and `say` are.

Fix: put a plain sentence first in each bullet and let the identifiers follow as depth, or gloss the tooling names once.

**snippet**:
```md
- bhrain is a peer dependency here at `>=0.39.0` (`package.json:80`), and `src/domain.roles/telepath/briefs/rule.forbid.riddles.md` already exists at bhrain tag `v0.39.0`. so every consumer of behaver has the parent rule that `implicit-background` cites
```

---

# nitpick.7: "a clone" and "the stone" used with no definition in the surfaces paragraph

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:50

"the surfaces are text a clone reads (the stone, via `rhx route.drive`; the self-review prompts, via `route.stone.set`) and the pull a human reads" leans on "a clone" (an internal agent term) and "the stone" with no definition in this text. Nitpick at this depth, but a stranger cannot say what reads these surfaces.

Fix: say "an agent working the route reads the vision template; the route tool prints it", and let `rhx route.drive` follow for depth.

**snippet**:
```md
no cli changes. the surfaces are text a clone reads (the stone, via `rhx route.drive`; the self-review prompts, via `route.stone.set`) and the pull a human reads.
```
