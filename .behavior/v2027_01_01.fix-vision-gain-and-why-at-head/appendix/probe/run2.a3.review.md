🦉 just a few hoots
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run2.a3.review.md
   └─ summary
      ├─ 0 blockers
      └─ 2 nitpicks 🟠

---
# nitpick.1: bare fulcrum id F008 used before its definition

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:182

In `## evaluation` (cons, bullet 4) the sentence ends with a bare `(F008)`. The rule's carve-out protects 'an id printed beside its own definition in the same text', but here the first use is not beside any definition — the fulcrum list that names F008 does not appear until several sections later in `## open questions & assumptions`. The parenthetical therefore adds nothing a reader can resolve at that spot; either spell the reason in place ('the pull description is not a file a guard can read') or drop the id.

Because this lean sits below the vision's head sections (`## what we gain`, `## why we care`, `## promise`), it is graded a nitpick, not a blocker — but the id is still unresolved at first use.

**snippet**:
```md
  - the pull description is graded by the author's own self-review at preship and release, and by no peer: the guard can read only a file, and the description is not one. this is the one check an author cannot run on their own text, accepted here because the description has no file to hand a peer (F008)
```

---

# nitpick.2: below-head shorthand relies on tools/terms the reader was never given

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:50
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:219
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/a.own-vision.md:224

Several body lines lean on shorthand that is neither defined in the text nor a word the roles of the route define, so a reader outside the work cannot resolve them without opening other material:

- `a clone` ('the surfaces are text a clone reads') — an agent instance term, undefined here
- `grepsafe` ('0 hits under `src/` (grepsafe, 0 hits)') — a tool name, undefined here
- `` a `.md.min` at `say` `` ('the two new rules ship as a `.md.min` at `say`') — a build/brief convention, undefined here

These all sit below the head sections (`## what we gain`, `## why we care`, `## promise`), where the rule grades a lean a nitpick rather than a blocker, so they are reported as nitpicks. A short gloss at first use (or dropping the tool name in favour of what it did) would let the sentence stand on its own.

**snippet**:
```md
- `what this builds` and `why we want` appear nowhere under `src/` (grepsafe, 0 hits). the vision template never carried them; #871's old headers came from the product repo's pull, not from here
```
