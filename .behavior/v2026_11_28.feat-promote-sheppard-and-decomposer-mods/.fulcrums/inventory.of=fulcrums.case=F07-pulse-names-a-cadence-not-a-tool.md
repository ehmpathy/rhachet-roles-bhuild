# F07 — the pulse names a cadence, not a tool

- **fork**: keep the source's `CronCreate` block as the one way to wake the pulse, or name the
  cadence (every three hours, off the hour, dies with the session) and offer `CronCreate` as one way
- **taken**: name the cadence. `CronCreate` is one brain harness's tool; a bhuild consumer on
  another brain would read a rule it cannot follow. the law is the cadence; the tool is a means
- **rework**: clean — prose in `howto.run-a-shepherd-pulse.md`
- **where**: `src/domain.roles/shepherd/briefs/howto.run-a-shepherd-pulse.md`
- **verdict**: answered. the role ships to a consumer on any brain, so its law can name no one brain's
  tool. the howto still names a cron tool as one way
