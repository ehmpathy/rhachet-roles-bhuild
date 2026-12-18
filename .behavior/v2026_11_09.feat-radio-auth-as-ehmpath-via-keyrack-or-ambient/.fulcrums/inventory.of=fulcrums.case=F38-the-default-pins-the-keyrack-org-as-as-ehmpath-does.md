# F38 — the default's as-ehmpath rung pins the keyrack org, as `--auth as-ehmpath` does

- **fork**: under S3 the default reads keyrack first on every box. its keyrack read can (a) keep the cwd repo's org (F12, the old keyrack default) · (b) pin `ehmpathy`, exactly as `--auth as-ehmpath` reads it
- **taken**: (b). the default is coalesce(as-ehmpath, as-human), so its first rung is as-ehmpath itself. under (a), a repo with no keyrack.yml throws at the keyrack read ("cannot construct slug … without keyrack.yml") before the ambient spot or as-human is reached, which the cli integration suite surfaced at once. the test env with no stub gh keeps the cwd-org keyrack default (F17)
- **rework**: clean — one constant in `getGithubTokenByEhmpathFirst`
- **confidence**: 80%. low because a repo that declares its own keyrack org for the robot token no longer reads that org under the default; it must name `--auth as-robot:via-keyrack(owner)`
- **where**: `src/domain.operations/radio/auth/getGithubTokenByEhmpathFirst.ts`; unit `getGithubTokenByAuthArg.ehmpathfirst.test.ts` [case1]
- **verdict**: approved (director): keep (b), and name it in the pr description
