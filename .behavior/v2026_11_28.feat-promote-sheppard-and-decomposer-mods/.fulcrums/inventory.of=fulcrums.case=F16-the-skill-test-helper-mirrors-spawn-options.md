# F16 — the skill test helper mirrors spawn options

- **fork**: make `cwd` and `env` of `invokeSkillViaBash` required and null-able, and the same for the
  render test's plan builder, or leave them optional
- **taken**: leave them optional. the helper sits under `src/.test/utils/` and wraps `spawnSync`,
  whose own options are optional; the `undefined`-input rule targets domain operations that thread
  an input down a call stack, which a leaf test helper does not. a null at 24 call sites adds noise
  and no discovery
- **rework**: clean — a required `cwd: string | null` and `env: Record | null`, one edit per call site
- **confidence**: 80%; the rule's letter says every internal input, so the reviewer reads it fairly. its
  reason is an input forgotten down a call stack, and here the caller is one line above the spawn
- **where**: `src/.test/utils/invokeSkillViaBash.ts`, the plan builder of
  `roadmap.render.integration.test.ts`
- **verdict**: kept, against 5.1 peer r7
