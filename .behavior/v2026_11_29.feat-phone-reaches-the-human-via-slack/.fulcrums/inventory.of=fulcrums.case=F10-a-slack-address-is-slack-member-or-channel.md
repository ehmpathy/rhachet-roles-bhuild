# F10 · a slack address is `phone://slack=<workspace>/member=<name>` or `channel=<name>`

- **fork**: a scheme of its own (`slack://member=<name>`) · `phone+slack://` · one `phone://` scheme with an `adapt=<supplier>` grain · one `phone://` scheme whose first key names the adapter · a `channel=grove|slack` grain
- **taken**: one `phone://` scheme; the first key names the adapter and its value is the adapter's root. slack: `slack=<workspace>`, then `member=` or `channel=`. each adapter declares the grains after its first key
- **why**: one grain fewer than `adapt=slack/org=`, since the adapter and its workspace are one fact. the grove form already has this shape, so it is backcompat. `channel=` as the adapter key would collide with slack's own `channel=`. the scheme never collides with the slack app's `slack://` deep links
- **the keys**: `slack=<workspace>` names the slack workspace targeted, never the repo's org. the keyrack `--org` is this repo's org; the workspace is the key's `--reach` (`phone://slack=<workspace>`), so one repo may keep tokens for several workspaces
- **rework**: clean: one transformer casts the form
- **confidence**: 92%
- **where**: dimensions `.the frame`; every case
- **verdict**: settled by the wisher (S9, S10, S15); `slack://` and `adapt=` are overturned
