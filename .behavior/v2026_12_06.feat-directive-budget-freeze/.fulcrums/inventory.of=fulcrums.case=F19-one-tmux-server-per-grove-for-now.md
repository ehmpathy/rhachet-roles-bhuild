# F19 — one tmux server per org: settled by the wisher, built in its own tree

- **fork:** a tmux server per org, so a wedged server of one org cannot blind another · the one
  server per grove that the duct layer runs today
- **taken:** the wisher settled it: one server per org (`-L duct-org-<org>`), a named outcome of the
  wish. it does not land in this pr, and no part of the socket flip lands here
- **why it is not in this pr:** the writer and its readers move together or not at all. a crew
  started on an org socket is invisible to every reader that asks the default server, and the
  readers are many: the duct registry (`ducts/<session>.json` carries no socket), `crew.fell`,
  the poll gather, the host list (`list-sessions` must union every org socket), `termwork`
  attach and its ssh form, `duct.send`, the ssh probe of `ductwork.uri`, and `duct.audit`. a
  half-landed flip would orphan live crews from `duct.send` and the kitty tabs
- **what the follow-up builds:** the registry records the socket of each duct at open; one seam
  resolves a session to its socket (the default server for an extant crew, so extant crews move on
  their next restart); the crew start path passes `-L duct-org-<org>`; every reader above asks that
  seam. clamp: two orgs on a scratch box give two servers, stop one, the other answers at once
- **what stays true in this pr:** the stow meter reads the process table, so a wedged server never
  blinds it (clamp `[case9]`), and a wedged server stops a stow loud (clamp `[case26]`)
- **rework:** dirty until the follow-up lands; the callers of the duct layer harden against one socket
- **confidence:** 70%
- **where:** `.dream/v2026_12_07.feat.per-org-tmux-servers.md`
- **verdict:** ruled by the wisher; built in a follow-up tree, `feat/per-org-duct-sockets`, because
  the flip spans the whole duct layer
