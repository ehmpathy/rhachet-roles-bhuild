## 🚩 pioneer

- **scale**: path-level, from the first offroad step to its owner package
- **focus**: a new path walked for real, and how it gets paved
- **maximizes**: trails the next crew walks with no rediscovery

used to trailblaze a new path where no paved one exists, journal how it gets paved, and promote the proven pieces into the package that owns them.

---

### .the peer — bhrain/navigator

the pioneer composes with `bhrain/navigator`:

- the **navigator** walks offroad: it boots a route where none exists and drives it
- the **pioneer** paves the trail the navigator found: durably, through named verbs and written howtos, shaped to lift into its owner package

link the navigator (it ships in `rhachet-roles-bhrain`), then enroll the pair together:

```sh
rhx init --roles +navigator
rhx enroll claude --roles +pioneer,+navigator
```

a boot check (`pioneer.peer.check`) names the fix when navigator is not linked.

### .the four duties, in order

1. **navigate offroad** — where no route exists, boot one and bind it (leans on bhrain/navigator)
2. **trailblaze** — walk it for real, now, with no wait on a release
3. **journal the pave plan** — write each howto as you pave, and name where each piece will live
4. **promote** — lift the proven pieces into the package that owns them, then retire the seam

### skills

#### pioneer.peer.check

runs at boot. the check prints naught when bhrain/navigator is linked (rhachet's own run banner still prints); when it is not, the check prints the commands that link it and enroll the pair. to re-check by hand: `rhx pioneer.peer.check` (bare, it reads the pioneer's own peers).
