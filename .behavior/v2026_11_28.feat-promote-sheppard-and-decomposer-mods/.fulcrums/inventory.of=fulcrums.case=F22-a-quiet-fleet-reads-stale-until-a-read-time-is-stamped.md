# F22 — a quiet fleet reads stale until a read time is stamped

- **fork**: `meta.asOf` is the day of the last posted version, so a day with naught moved reads
  `stale` to the check. stamp a separate read time, or refresh `asOf` on an unmoved apply, or name
  the quiet day in the howto and leave the schema
- **taken**: name it in the howto (step 5 now says a quiet fleet posts no version) and leave the
  schema. `asOf` is read by the page template for its overlay, so a second stamp is a schema change
  that moves the page, the render's checks, and every snapshot that carries a meta
- **rework**: clean — add `meta.readAt`, write it on every apply, let the check read it
- **confidence**: 60%; the stale mark on a quiet day is real friction, and the howto only names it
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.{pull,check}.sh`,
  `src/domain.roles/shepherd/briefs/howto.run-a-shepherd-pulse.md`
- **verdict**: open
