# F3 · the keys are org-scoped; one member key, a reach per human

- **fork**: `EHMPATH_BEAVER_SLACK_TOKEN` + `EHMPATH_BEAVER_SLACK_COMMANDER_USER` in env `prep` (the carried pavement) · one key per human, `PHONE_SLACK_MEMBER_OF_<NAME>` (the vision) · one key `PHONE_SLACK_MEMBER`, one keyrack reach per human (the blueprint)
- **taken**: the third, with the second as its fallback. owner `ehmpath`, env `all`, org from the repo manifest. the reframe (S8) adds a twin for channels: `PHONE_SLACK_CHANNEL`, a reach per channel name. each exid an address needs sits in the keyrack behind the name the address carries, for either kind. the wish binds only the user id to the keyrack; the channel id follows for one rule across kinds, at the cost of one keyrack set per channel. the clean flip keeps the channel id in the contact file in the untracked cache
- **why**:
  - a key name with a person or an org baked in cannot serve a second org
  - a key read with no org takes the repo manifest's org (`rhachet/dist/domain.operations/keyrack/asKeyrackKeySlug.js:79-84`), so each org reads its own keys with no org in the code
  - the unlock skips a key the repo manifest does not declare (`session/unlockKeyrackKeys.js:211-214`); a reach is not part of the slug (`setKeyrackKey.js:24-28`), so one declared `PHONE_SLACK_MEMBER` covers every name an org picks at run time
  - both names ship in the dispatcher's `keyrack.yml`; a repo manifest extends it via `rhx init --keys` (`initKeyrackRepoManifest.js:59-95`). the connect writes no file, and no human's name lands in a tracked file
  - the owner is the identity whose vault the seats unlock (`ehmpath`); the org is a separate axis
- **rework**: clean: the key names are consts in `PHONE_SLACK_KEYS.ts`; the fallback swaps one key builder
- **confidence**: 70%. a reach read and an `env.all` role key read are traced in the code, not yet run; the first step of execution runs both, and falls back to one key per human if either fails
- **where**: blueprint `.the keys`; vision case=1, case=2, case=6 [t0..t1]
