# F8 — the peer floor moves with the devDep in one edit, not under a test

- **the fork:** (a) a test that fails while the `rhachet` peer floor sits below the version the clamp
  proves · (b) no test; part 2 raises the floor and bumps the devDep in one edit, and the clamp runs
  on that devDep
- **taken:** (b)
- **why:**
  - the version (a) must compare against is the first release that carries #735, and it does not
    exist. a constant set now is a guess, and a skipped test is the shape `rule.forbid.failhide`
    forbids
  - the form that needs no constant, `floor >= devDep`, binds every future devDep bump to a consumer
    floor raise. that is a release policy for the whole package, wider than this wish
  - the merge is already gated: the clamp is red until the cured devDep lands (F6), and part 2 is the
    one edit that turns it green, the floor in the same diff
- **what (b) leaves open:** a later devDep bump with no floor raise; the clamp would stay green on
  the devDep while an older admitted rhachet still fails. the gap is the same one every peerDep in
  this package carries
- **rework:** clean — one test file, no prod change
- **confidence:** 75%. low part: two review rounds asked for (a), and its policy cost is argued, not
  measured
- **where:** `package.json` `peerDependencies.rhachet`; yield part 2
- **verdict:** awaits the commander at the pr
