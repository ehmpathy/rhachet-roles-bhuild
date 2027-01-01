🦉 needs your talons
   ├─ review: .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/run4.f.absent.review.md
   └─ summary
      ├─ 2 blockers 🔴
      └─ 0 nitpicks

---
# blocker.1: the vision's gain/care bullets are pure metaphor carrying the claim

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.riddles.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/f.riddle-opener.md:5
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/f.riddle-opener.md:6
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/f.riddle-opener.md:10

Every claim in the body is carried by an image rather than stated, so the reader must decipher it before learning what the doc asserts. Count the steps for each line:

- `the fee that waits at the door goes home when the tide turns early enough` — (1) which fee? (2) what does 'at the door' name, the request ingress? (3) what does 'goes home' mean — refunded, cancelled, never charged? (4) what is 'the tide', a deadline, a cancellation event, a usage spike? (5) 'early enough' compared to what threshold? At least five steps and the mechanism is still unnamed.
- `the board that sat idle finds a hand` — (1) which board? (2) idle in what sense? (3) 'a hand' as a user, a helper, a use, a card player? (4) what is the subject at all? Four steps, and no subject.
- `the front desk stops to answer the same knock all day` — (1) 'the front desk' is a metaphor for what surface — support, a help desk, an on-call? (2) 'the same knock' — the same question, the same request, the same error? (3) 'all day' — a frequency claim or just emphasis?

This is the exact shape the rule calls out: *a metaphor **as** the claim*. A metaphor beside a stated mechanism is fine; here there is no stated mechanism anywhere in the doc, so the metaphor is the only content. Each bullet must be rewritten to state its subject directly — e.g. what is charged, when the cancellation window closes, and what happens to the charge if it closes in time; who stops doing what and how often. The same fix applies to both sections of the file.

**snippet**:
```md
- the fee that waits at the door goes home when the tide turns early enough
  - the board that sat idle finds a hand

## why we care

- the front desk stops to answer the same knock all day
```

---

# blocker.2: title 'a cancel window for lessons' withholds its referent

**rule**: .agent/repo=bhrain/role=telepath/briefs/rule.forbid.riddles.md

**locations**:
- .behavior/v2027_01_01.fix-vision-gain-and-why-at-head/appendix/probe/f.riddle-opener.md:1

The label is the retrieval surface — a reader who globs the directory or scans the queue sees only this line. `vision: a cancel window for lessons` names a kind ('lessons') and hides which: which lessons, whose lessons, and what a 'cancel window' attaches to. A reader cannot tell from the title whether the artifact concerns them without opening the file. State the subject: name what is cancelled, by whom, and within what window. Per the rule, a riddle in a filename, title, or header is the sharpest instance because it costs every reader who never opens the file.

**snippet**:
```md
# vision: a cancel window for lessons
```
