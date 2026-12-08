# F22 — the withheld reason's verb is `reads as`, not the banned verb

- **fork:** (a) the dirty-box reason reads `peer input box reads as typed text`, and every stall reason this pr adds extends that string · (b) revert to the prior verb and carry it into each new stall reason, notice, fixture, and snapshot, as 5.3 r012 blocker.1 asks; land the verb in its own pr, or with the wisher's explicit approval (r012 i005)
- **taken:** (a)
  - the prior verb is a forbidden term in this repo: the mechanic role's forbid-term brief for it grades any use a blocker. the forbid-terms write hook refuses any file write that contains it; it refused three writes in this stone alone, this fulcrum's first draft among them
  - this pr does not merely keep the old string: it writes it into new artifacts — the stall reason (`withheld 10m+: <reason>; suspect … check … cure`), the pane notice, the render and acceptance fixtures, and their snapshots. under (b), each new artifact would ship a blocker-graded term
  - the change is one verb, the smallest edit that clears the term. it does not rewrite the reason's sense, its order, or its other words, so it does not enter #753's scope (the reason text redesign)
  - the four extant assertions that moved (`asPhoneSayOutcome.test.ts`, acceptance case11 `has:` + `toContain`, the case11 snapshot line) moved with the string they pin. each still proves the same contract: the dirty-box reason is named to the sender
  - the pr body says the verb change is intended (yield `### pr notes`), so a reviewer of the pr sees it named, not buried
- **rework:** clean. one string, swapped in its producer and the fixtures that pin it; no caller branches on it
- **confidence:** 80% — the term rule is unambiguous; the residual doubt is whether a human would rather keep #768 byte-pure and land the verb in #753
- **where:** `src/domain.operations/phone/daemon/asPhoneSayOutcome.ts` · its test · `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` case11
- **verdict:** —
