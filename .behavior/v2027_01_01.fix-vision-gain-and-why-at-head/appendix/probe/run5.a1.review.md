🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run5.a1.review.md
   └─ summary
      ├─ 1 blocker 🔴
      └─ 8 nitpicks 🟠

---
# blocker.1: coined term `a lean` used in the vision opener (`## promise`) and never defined

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.insider-priors.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:28
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:26

`## promise` is one of the opener sections that `rule.forbid.insider-priors` (and its peer `rule.forbid.implicit-background`) grades as a blocker.
Line 26 says the text "leans on no background the reader lacks"; line 28 then uses the bare noun "a lean": "a reviewer raises a lean as a defect".
`lean` is a term of art lifted from `rule.forbid.implicit-background`'s own wording ("the text leans on what its reader was never given"). It is a coined term, not a word anyone knows, and it is never explained anywhere in this document. A reader with zero context asks "a lean of what?" and must fetch the rule text to follow the promise.
repair: say the thing in plain words, e.g. "a reviewer raises a line that depends on background the reader was never given as a defect", or define the word at first use ("a lean: a line whose sense needs another file the reader has not read").

**snippet**:
```md
  - a reviewer raises a lean as a defect
```

---

# nitpick.1: run-on bullet in `## what we gain` fuses two points with one `and`

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:5

The first bullet of `## what we gain` carries a second claim after a comma-`and`: "open any change we propose" (the act) and "its first lines tell you what gets better" (the benefit). The rule's form wants one bullet, one point, with the detail or the "so" on a child bullet; its grade table names "a run-on bullet: one bullet with a second and, so or which" a nitpick.
repair: split, e.g. "- every change we propose opens with its benefit" / "  - in its first lines, before anything else".

**snippet**:
```md
- open any change we propose, and its first lines tell you what gets better
```

---

# nitpick.2: distant referents inside the two opener sections (`it`, `this`, `both`)

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.decode-friction.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:7
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:9
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:17

Three bullets in the opener lean on a pronoun whose subject sits bullets back, so the reader must look back and assemble it:
- line 7: "read `it` with the same ease" — `it` is the change proposed in the bullet above, and "the same ease" compares to an unstated baseline.
- line 9: "a text that fails `this`" — `this` is the whole plainness standard built across the two bullets above; the promise-standard it fails is never named in this line.
- line 17: "so `both` pay, each time" — `both` is two sibling bullets up (a newcomer, an expert).
In the opener of a vision these also grade under `rule.forbid.insider-priors`'s reader rules. repair: repeat the noun ("a newcomer and an expert read the change with the same ease"; "a change that fails the plain-word test goes back to its writer"; "so a newcomer and an expert both pay, each time").

**snippet**:
```md
- a text that fails this goes back to its writer
```

---

# nitpick.3: `prior` used as a bare noun in `## promise` before it is explained

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.insider-priors.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:25

"each needs no prior" uses `prior` as a count noun — a term of art from this ruleset (`insider-priors`), not a word a stranger reads without a question. The colon clause that follows does explain it (so it is not a full blocker), but the word arrives unexplained at its first use.
repair: lead with the plain claim, then the colon, e.g. "each needs no background the reader lacks: every word is one anyone knows, or is explained where it first appears".

**snippet**:
```md
  - each needs no prior: every word is one anyone knows, or is explained where it first appears
```

---

# nitpick.4: teaser header `the aha.` names an emotion, not a fact

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.riddles.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:160

`**the aha.**` is the rule's own bad example of a teaser header ("names an emotion, never a fact"; the rule repairs `## .the aha` to a header that states the constraint). The content under it is plain and worth keeping: a reviewer reads two short sections and knows whether they care, and why.
repair: rename the label to the claim it carries, e.g. `**the reviewer decides from the head alone.**`.

**snippet**:
```md
**the aha.** the reviewer reads two short sections and knows whether they care, and why. the rest of the pull is detail they can trust is about the subject they just understood.
```

---

# nitpick.5: walkthroughs and chained paragraphs where an outline was owed

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.narration.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:55
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:57
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:61
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:156
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:158
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:160

Below the opener these grade as nitpicks, but the form defect is real: several passages serialize an outline in sequence.
- lines 55 and 57: two multi-claim paragraphs (peer review / self-review) told as prose rather than as bullets, each chaining three or four claims with semicolons and full stops.
- line 61: "no cli changes. the surfaces are text a clone reads (...) and the pull a human reads." — a preamble plus its claim in one paragraph.
- lines 156 and 158 (`before.` / `after.`): chronological walkthroughs of the current and new flow, five claims apiece, joined by "so" and "and"; the rule names the walkthrough smell ("first we tried A, then B... state C and why").
- line 160: the second sentence is a second claim fused onto the first.
repair: nest each set of claims as an outline (the `before`/`after` pair is the clearest win: one bullet per broken step and per fixed step).

**snippet**:
```md
**before.** a driver fills the vision template top to bottom. the first header it meets is `## the outcome world`, so the vision begins on a day-in-the-life story, and the benefit shows up somewhere in the middle, if at all. at preship the pull description is written from the route's own words: "closes the stone", "the lane re-raised blocker.2", "per F004". a human opens it, meets four terms they never learned, and either asks a question or skims and approves.
```

---

# nitpick.6: bullets holding two or more concepts, and bullets well past ~20 words

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.require.bulletize.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:43
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:44
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:45
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:184
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:188
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:190
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:191
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:213
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:215
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:216
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:217
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:218
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:230
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:231
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:232
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:233
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:234
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:235
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:239
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:240
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:241
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:245
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:246
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:247
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:248
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:249

Numerous bullets carry a second sentence or a second claim on one line ("a bullet that holds two concepts" / "a bullet past ~20 words"), so the tree that the outline was supposed to carry must be rebuilt by the reader. Every occurrence:
- lines 43, 44, 45: each numbered piece is two sentences ("... opens with ... . they sit above `## promise`"; "... says what we gain ... . it gains the two headers by name ..."; "... in a pull description. it says what each section has in it ...").
- line 184: three claims on one bullet ("yes, for new text. the template puts the two heads first ...; the rule and the self-review catch ...").
- line 188: one line of three parallel counts.
- lines 190, 191, 193: each a sentence plus a second claim (line 193 runs to ~45 words and ends with a parenthetical id).
- lines 239, 240, 241: each 40+ word bullets with three or four claims ("gain and promise overlap: both say ... the line between them: ... if a reviewer finds ...").
- lines 245, 246, 247, 248, 249: each an em-dash chained bullet of two to four claims.
- lines 213, 215, 216, 217, 218: answered questions carrying two or three claims each (line 215 alone has three sentences plus a cross-reference).
- lines 230, 231, 232, 233, 234, 235: research bullets of 30–50 words apiece, each fusing a finding and its consequence.
repair: split each into a parent bullet and a nested child for the second claim; keep the detail, drop the fusion.

**snippet**:
```md
  - two more sections at the head of a vision that already has `## promise` and `## not ours`. the top now has four short sections before the outcome world
```

---

# nitpick.7: undeclared vocabulary: the `feel × care` table (`happy × critipath`, `sharp × alterpath`) and `verdicted`

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.decode-friction.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:164
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:166
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:168
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:172

Line 164 says the experiences are "decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`", and the table at lines 166–174 grades every row on an axis called `feel × care` with values `happy × critipath` and `sharp × alterpath`. None of these terms is declared or defined anywhere in this document: `verdicted` is a coined verb, `cell` is undefined, and `critipath`/`alterpath`/`feel`/`care` are invented category names a reader must look up in another file.
repair: either declare the taxonomy in one line above the table (what `feel` is, what `care` is, what `critipath`/`alterpath` mean) or drop the column and state each case's verdict in plain words.

**snippet**:
```md
| 1 | a driver writes a vision; the template hands it the two heads first | happy × critipath |
```

---

# nitpick.8: undefined artifacts, ids, and jargon below the opener (a lean on unread documents)

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:45
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:55
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:63
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:81
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:97
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:121
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:184
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:192
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:193
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:194
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:214
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:217
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:218
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:230
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:235

Below `## what we gain` / `## why we care` / `## promise` these are nitpicks at most, but each is a sentence whose sense rests on a document, an id, or a coined word the reader was never given:
- line 45: "the riddle start from the measured case" — which case, and where it was measured, is never stated in this text.
- lines 55, 81, 97, 217: "extant" used as jargon ("the shape of their extant peer reviews", "the extant shape of their ... peer review", "bhrain's extant tree", "no extant behaver dir").
- line 63: "892's `## promise`" — a bare pull/issue number with no local definition.
- line 81: "892's `requirement-collapse`" and `templates/1.vision.guard.light:168` — undefined artifact names and a file:line pointer.
- line 121: "the pull text of case=3" — the `case=3` row appears only later in the table (line 170).
- line 184: "the pit of success" — a coined phrase used as the claim.
- line 192: "`implicit-background` is a booted cue alone" — "booted cue" is never defined here.
- line 193: "(F008)" — a bare fulcrum id with no definition in this text (the F001–F008 bullets at lines 206–209 come much later).
- line 194: "the behaver boot grows from 3,900 to 4,400 tokens" — "behaver" and "boot" are undefined in this document.
- line 214: "bhrain `v0.39.0`, the peer floor" — "peer floor" is undefined.
- lines 217, 218: role labels `[research]` and `[wisher]` used as headings with no gloss ("only the wisher knows").
- line 230: "(grepsafe, 0 hits)" — `grepsafe` is an undefined tool name.
- line 235: "ship as a `.md.min` at `say`" — what `say` is and what a `.md.min` is are not defined.
repair: define the term or the id at first use, or replace it with the plain fact ("the case that showed it", "the current peer reviews", "the id F008 in the fulcrum list below").

**snippet**:
```md
  - a review reply, a pull comment, a report, or a dispatched task passes through no guard, so there `implicit-background` is a booted cue alone
```
