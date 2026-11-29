# F34 — the shipped shape is clamped per artifact, not by one installed-package test

- **the fork**: no single test installs the built package into a consumer and walks it from push to stop through the `.agent` link (r10.nitpick.3 and r10.nitpick.4, i005). options: (a) one acceptance test over a packed and installed package · (b) clamp each seam where it lives
- **taken**: (b). each seam has its clamp: the behaver `mech.yml` suite asserts dist ships the same file; the role-artifacts suite pins the rsync line that ships `**/mech.yml` and `**/inits/**/*.sh`; the hook suite runs the cold read from the package's own `dist`; the dao suite writes the age file the hook suite reads, through the real `upsert`; the push suites cover the queue write; hook `[case20]` runs the real `set` through the built cli. a pack-and-install acceptance run costs a full install per run, to prove the rhachet link this repo does not own
- **rework**: clean — one new acceptance suite
- **confidence**: 75%
- **where**: items 33 and 35, the suites named above
- **verdict**: —
