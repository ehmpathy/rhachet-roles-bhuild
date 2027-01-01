🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run6.d.review.md
   └─ summary
      ├─ 3 blockers 🔴
      └─ 0 nitpicks

---
# blocker.1: Vision opener is written entirely in insider route jargon

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.insider-priors.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:6
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:10

The opener sections (`## what we gain`, `## why we care`) must read plainly to a reader who never saw this repo. Every bullet here leans on route-insider words: `driver`, `gate`, `fulcrum`, `stone`, `route`, `blocker`, and a bare code word `CL004`. Per `rule.forbid.insider-priors`, a route word in an opener is an insider word with no exemption: `driver`, `stone`, `gate`, `blocker`, `fulcrum` are exactly the examples the rule forbids in `## what we gain` / `## why we care`. A stranger must look up or guess all of these before they can say what gets better and why. Rewrite in plain terms (e.g. 'a person who writes the work cannot send it to review yet, not until each call that could tip a lot is settled') and define or drop `CL004`.

**snippet**:
```markdown
- the driver is blocked at the gate until each fulcrum is settled
  - so the stone passes once the route is clear
```

---

# blocker.2: Opener leans on an unread artifact and a bare, undefined id (`CL004`, 'the next round')

**rule**: .agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:10

In a vision's `## what we gain` and `## why we care` sections, a sentence whose sense rests on an artifact the reader has not read is a blocker. Here `as in CL004` cites a bare code id that is never defined in the text, so a stranger cannot know what case `CL004` is or what it showed. Likewise `the blocker returns on the next round` presupposes 'the blocker' and 'the next round' from prior context the reader was never given. Per the rule: state the point plainly in the sentence (`why does the problem recur today? what is the cost?`), and cite `CL004` only afterwards as depth beside a clause that already reads on its own.

**snippet**:
```markdown
- the blocker returns on the next round, as in CL004
```

---

# blocker.3: Undeclared jargon requires lookups in the opener

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.decode-friction.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:6
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/d.insider-opener.md:10

The opener uses a cluster of terms this text never declares: `driver`, `gate`, `fulcrum`, `stone`, `route`, and `blocker`. Each is an undeclared symbol/jargon that charges the reader a lookup before the claim lands; `blocker` in `## why we care` is used as though its sense were already established. Per `rule.forbid.decode-friction` this is the 'undeclared jargon' fetch shape, and in a vision opener the telepath reader rules still block. Replace each term with the plain referent (`the person who writes the work`, `the review`, `each decision that could tip a lot`, `the work`) or declare it right there before use.

**snippet**:
```markdown
- the driver is blocked at the gate until each fulcrum is settled
```
