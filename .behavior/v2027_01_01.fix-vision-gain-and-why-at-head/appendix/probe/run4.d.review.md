🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run4.d.review.md
   └─ summary
      ├─ 2 blockers 🔴
      └─ 2 nitpicks 🟠

---
# blocker.1: stone yields are reports and carry bare ids and unread references

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/7.1.reflect.yield.md:10
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/5.3.verification.yield.md:49
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/5.3.verification.yield.md:67
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/6.preship.yield.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/6.preship.yield.md:7
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/6.preship.yield.md:8
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/5.1.execution.from_vision.yield.md:15

the rule's set includes 'a report', and for a report it binds on the whole text: a bare id or code word, undefined at first use, is a blocker, and so is a sentence whose sense rests on an artifact the reader was never given.

the four yield files this route leaves for its reviewer are such reports, and they lean on ids that are defined nowhere in them:

- `5.3.verification.yield.md`: 'the preship refusal (cases 3 and 7) is owed: CL001' — `CL001` appears with no gloss anywhere in the text; and the probe row quotes `S014`, `F007`, `#412`, `stone 4` as raw references.
- `7.1.reflect.yield.md`: '... that work is in the pull or owed in CL001.' — the same bare `CL001`.
- `6.preship.yield.md`: 'closes #871, #869 and #870' — three bare issue numbers; 'the tail journey' (a word the reader was never taught); 'the dirty dependency files and actor settings on this box' — 'this box' is a thing the reader was never given.
- `5.1.execution.from_vision.yield.md`: 'the later of pulls 888 and 892 takes main in' — two bare pull numbers, undefined at first use.

fix: give each id a plain gloss at first use (what the cascade is about, what the pull does), or drop the id; say what 'the tail journey' and 'this box' are in plain words, or range them out of a text a stranger reads.

**snippet**:
```markdown
the rest of the review rounds asked for real work, and that work is in the pull or owed in CL001.
```

---

# blocker.2: the vision's `## promise` opener uses coined rule terms a stranger does not know

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.insider-priors.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:32
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:35

`## promise` is in the blocker reach of this rule ('`## what we gain`, `## why we care`, `## promise` of a vision; a prior there: blocker'). a prior is 'a coined term, id, or step name' or 'a word used before it is explained'.

the promise section of this vision leans on this very rule set's own coinages instead of plain words:

- 'each needs no prior' — 'a prior' as a noun (meaning prior knowledge) is a coinage of `rule.forbid.insider-priors`; a stranger reads 'prior' as an adjective at best, and the colon after it only names the rule's follow-up, never what a 'prior' is.
- 'a reviewer raises a lean as a defect' — 'a lean' as a noun (meaning a reliance on unread background) is coined by `rule.forbid.implicit-background` and never explained; a stranger reads 'lean' as a verb.

fix: say it in the reader's words, e.g. 'each word is one anyone knows, or is explained where it first appears' and 'a reviewer sends it back if any line needs a file or a word the reader was never given'.

**snippet**:
```markdown
  - each needs no prior: every word is one anyone knows, or is explained where it first appears
- any text a reader outside the work reads leans on no background the reader lacks
  - a vision, a pull description, a review reply, a comment, a report, and a task sent on to someone else
  - a reviewer raises a lean as a defect
```

---

# nitpick.1: the vision cites bare fulcrum/issue ids and unglossed coinages below the opener

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:41
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:42
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:43
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:204
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:217
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:218
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:219
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:220
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:228

below `## what we gain`, `## why we care`, and `## promise`, a lean on what the reader was never given is a nitpick at most, and a word the roles of the route define is no defect. the vision body still carries ids and coinages that a reader cannot resolve from the text:

- `F001`, `F002`, `F004`, `F008`, `F003` appear at the end of bullets with no title beside them anywhere in this vision (their titles live in a separate fulcrum inventory file the reader has not been given);
- 'bhuild #875 (pull 892)' and 'pull 892' / '892's ...' are pulls the reader was never given;
- 'bhrain's telepath role', 'behaver', 'sprout' and 'a cascade' are roles/artifacts of this factory, unused and undefined in the text.

fix: print each id beside its name (e.g. 'F001: the headers drop the lead dot'), say 'the rule' instead of 'behaver', and say what a 'sprout' and a 'cascade' are in plain words on first use.

**snippet**:
```markdown
- the headers drop the lead dot the issue wrote (`.what we gain`): every header in the vision template is bare. F001
```

---

# nitpick.2: a run-on bullet joins two points in `## what we gain`

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/1.vision.yield.md:15

the rule grades 'a run-on bullet: one bullet with a second "and", "so" or "which"' as a nitpick, and its form says 'one bullet makes one point, in one short line; the detail, the "so" and the "because" go in a bullet below it'.

this bullet packs a list of surfaces plus a second, separate claim ('but no check reads them') into one line; split it: one bullet for which surfaces follow the rule, and a sub-bullet for the fact that no check reads some of them.

**snippet**:
```markdown
  - a reply, a comment, a report and a task we send on follow the same rule, but no check reads them
```
