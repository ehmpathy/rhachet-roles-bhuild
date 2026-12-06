# F24 · aws.params refuses a reach, so the workspace cannot be the reach there

- **found**: rhachet 1.54.5's vault reach policy marks aws.params UNADDRESSABLE: a `--reach` on its get, set, or del is refused with a ConstraintError (`KeyrackVaultReachPolicy.js:20-49`, `vaultAdapterAwsParams.js:63-67`). its param path has no reach segment, and the ssm charset forbids `:` and `=`. os.secure, os.direct, os.daemon, and 1password accept any reach exid, `phone://slack=sandpine` included
- **fork**:
  - (a) embed the workspace in the key name on every vault: `PHONE_SLACK_BOT_TOKEN__sandpine`, `PHONE_SLACK_MEMBER__sandpine__bert`; no reach at all; one path
  - (b) the reach on os.secure, the embedded name on aws.params; two paths, one transformer picks
  - (c) aws.params keeps one workspace per repo org (no reach), os.secure keeps the reach; a second camp workspace is not supported
  - (d) ask rhachet to address a reach on aws.params (a hashed path segment, as os.secure does); dispatched upstream, a dream; one of the above meanwhile
- **taken (best guess)**: (b). the commander's frame stands where keyrack allows it (the workspace is the reach); aws.params, which cannot address one, takes the same name embedded in its key. one transformer, `asPhoneSlackKeyAddress({ key, reach, vault })`, owns the split, and (d) retires it later
- **rework**: clean: one transformer, one fixture set
- **confidence**: 60%; a two-path key address is the shape a reader is least likely to expect
- **where**: blueprint `.the keys`, `.phone.auth`; vision case=1 [t1.1]
- **verdict**: open, flagged to the commander mid-execution
