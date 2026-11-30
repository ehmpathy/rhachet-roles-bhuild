# F9 — the labeled-read clamp lands with the bump

- **the fork:** (a) keep F6: the pr carries the labeled-read cases red until a rhachet release
  carries #735 · (b) the pr goes green now: it carries the safety cases (bare read, never a clear
  box over typed text); the labeled-read cases (entries 6, 9) land with part 2's bump
- **taken:** (b). the director's fire asks for the pr open and green by its deadline of 2026-11-29, and
  rhachet#735 is CONFLICTING and unmerged (1.54.5 shipped without it), so (a) cannot go green
- **why it is defensible:** a clamp lands with its fix (`rule.require.clamp-edge-cases`). the
  labeled-read fix is the bump, so its clamp lands there. the safety cases are true today and ride now
- **rework:** clean — the full suite is kept verbatim at
  `appendix/rhachetCloneInputState.integration.test.full.ts.txt`; part 2 restores cases 1, 3, 6
- **confidence:** 70%. low part: the approved vision put the red clamp in this pr (F6); the
  director may prefer a red pr that shows the wall
- **where:** `src/.test/rhachetCloneInputState.integration.test.ts`; yield part 2 and part 3
- **verdict:** open, for the director
