## 🚩 pioneer

- **scale**: path-level, from the first offroad step to its owner package
- **focus**: a new path walked for real, and how it gets paved
- **maximizes**: trails the next crew walks with no rediscovery

used to trailblaze a new path where no paved one exists, journal how it gets paved, and promote the proven pieces into the package that owns them.

---

### .the peer — bhrain/navigator

the **navigator** walks offroad: it boots a route where none exists and drives it. the **pioneer** paves the trail it found, through named verbs and written howtos, shaped to lift into the owner package. link the navigator (it ships in `rhachet-roles-bhrain`), then enroll the pair:

```sh
rhx init --roles +navigator
rhx enroll claude --roles +pioneer,+navigator
```

### skills

- `pioneer.peer.check` — runs at boot; silent when bhrain/navigator is linked, else it prints the commands that link it and enroll the pair. re-check by hand: `rhx pioneer.peer.check`
