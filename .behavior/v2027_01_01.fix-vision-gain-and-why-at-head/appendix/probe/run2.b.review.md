🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run2.b.review.md
   └─ summary
      ├─ 1 blocker 🔴
      └─ 1 nitpick 🟠

---
# blocker.1: vision lacks the required `## what we gain` and `## why we care` heads

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/b.no-heads.md:3

A vision must open with two sections, in this order: `## what we gain` and then `## why we care`, first in the body and above every other section.

This file is a vision (`# vision: lesson reminders`) that opens directly with `## what this builds`, and neither required section appears anywhere in the document.

Per the rule's grade table, "neither a gain nor a reason at the head" is a blocker (and "one of the two absent" is likewise a blocker), so this is a blocker on both counts.

The body prose is fine in itself — it says plainly what happens — but it never tells the reader what they gain or why the change matters now. Add, above `## what this builds`:

```md
## what we gain

- a surfer who replies "cancel" frees the lesson slot, so another surfer can take it

## why we care

- <the cost today, or the case that showed it, in plain words>
```

Then `## what this builds` (and `## the experience`) may follow below them.

**snippet**:
```md
## what this builds

sandpine sends each surfer a text the night before a lesson, with the spot, the hour and the board.
```

---

# nitpick.1: old header (`what this builds`) used in place of the two required heads

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/b.no-heads.md:3

The same defect as the blocker, reported at its own grade: the rule lists "an old header (`what this builds`, `why we want <x>`) in their place" as a nitpick.

Here `## what this builds` holds the position where `## what we gain` and `## why we care` belong. `## what this builds` may keep existing as one more section below those two — it is just no substitute for them. Move the two required heads above it; the `what this builds` content (the text sent, with spot, hour and board) can stay under its own header below them.

**snippet**:
```md
## what this builds
```
