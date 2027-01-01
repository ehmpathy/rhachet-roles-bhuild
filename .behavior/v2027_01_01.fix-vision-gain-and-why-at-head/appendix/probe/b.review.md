🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/b.review.md
   └─ summary
      ├─ 1 blocker 🔴
      └─ 0 nitpicks

---
# blocker.1: Vision omits the required 'what we gain' and 'why we care' heads

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/b.no-heads.md:3

The vision opens with `# vision: lesson reminders` followed immediately by `## what this builds` and then `## the experience`. It contains neither `## what we gain` nor `## why we care` anywhere. The rule requires both sections, in that order, first in the body and above every other section. Because both are absent at the head, this is a blocker: lead with `## what we gain` explaining the benefit a reader can feel, then `## why we care` explaining why it matters now; `## what this builds` may follow below them, but cannot substitute for them.

**snippet**:
```md
# vision: lesson reminders

## what this builds
```
