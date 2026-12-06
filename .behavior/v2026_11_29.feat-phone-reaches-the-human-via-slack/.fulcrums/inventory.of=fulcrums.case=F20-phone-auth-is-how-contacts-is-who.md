# F20 · `phone.auth get | gen | set | del` is how; `phone.contacts` is who

- **fork**: the org's connect walks inside the first contact set (F13) · a skill of its own per adapter per org
- **taken**: `phone.auth`, per adapter per org, on the sanctioned verbs:
  - `get`: lists each adapter and checks each key it needs in the keyrack (absent · locked · set · proven); never a secret
  - `gen`: generate auth, a guided setup; findsert. it walks the adapter's steps and, at a tty, takes each absent key at a hidden prompt and hands it to `rhx keyrack set`. a rerun with all in place re-proves and writes naught. no tty → it names the keyrack command, exit 2. it ends with the adapter's proof call (slack: `auth.test`)
  - `set --key <KEY>`: overwrite one key (a rotate, a reinstall), the same hidden-prompt alias of `rhx keyrack set`, then the proof
  - `del`: drop the adapter's keys for that org on this grove; one drop cuts every seat's reach to that adapter
  - `gen`, `set`, `del`: human only
  - `--vault aws.params` or `--vault os.secure`, passed to `rhx keyrack set`. no default: `gen` with no `--vault` asks at its prompt, and explains: on a grove in the camp, `aws.params` (one token per org for every grove); otherwise, `os.secure` (this grove alone). no tty and no `--vault` → refused, both named. `set` writes into the vault that already has the key. a contact's per-name key goes into the same vault as its adapter's auth
- **the reach (S15)**: each verb takes `--reach <address root>`, e.g. `--reach phone://slack=sandpine`. the keyrack `--org` is the repo's own (`@this`), the owner of the keys; the reach names the far workspace, so one repo may keep keys for several workspaces. a per-name key's reach is its full address (`phone://slack=sandpine/member=bert`)
- **the split**: per adapter per org (slack: the bot token) → `phone.auth`; per name (slack: a member or channel id, and the hello) → `phone.contacts set`, which also takes its key at a hidden prompt
- **the grove**: its auth is ambient, the grove's own access; it declares no keys, and `get` lists it as such
- **why**: auth is how the phone reaches an adapter; contacts are who a seat may reach through it. two concerns, two skills. `gen` and `del` mirror (ensure present · ensure absent), as `rule.require.get-set-gen-verbs` asks
- **rework**: clean: no code yet
- **confidence**: 90%
- **where**: case=1; the vision's surface and `.the adapter contract`
- **verdict**: settled by the wisher (S13); the vault default overturned (S14)
