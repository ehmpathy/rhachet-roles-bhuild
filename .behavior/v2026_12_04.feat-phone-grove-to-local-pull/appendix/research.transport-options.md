# research — grove-to-laptop transport, with no inbound laptop port

## .the facts on the ground

probed 2026-12-04 from grove-ahbode-hetzner-v20261119 via `rhx grove.reach.probe --host pop-os`:

- pop-os is a tailnet peer: `active; direct`, a tailscale pong in 120ms
- `ssh camper@pop-os` → `connect to host pop-os port 22: Connection timed out` (both via `~/.ssh/config` and `-F /dev/null`)
- the grove shows as a tagged device; pop-os is owned by a user
- this grove has no `~/.git.forest`: today a send to `grove=pop-os` dies at `getOneSshAlias` (`grove pop-os is not registered`) and settles FAULTED, before any network call
- the laptop already reaches each grove: outbound `ssh <alias>` as camper over the tailnet (`v2026_11_13.feat-supervisor-reach-over-tailnet`, shipped in #663)

## .the options, graded

efficiency = latency to the receiver, cost per tick, parts that can fail. security = new listeners, new trust, new credentials. 1 (worst) to 5 (best).

| # | option | efficiency | security | verdict |
|---|---|---|---|---|
| A | **laptop pulls over its own outbound ssh** from a grove-level spool | 4 | 5 | **picked** |
| B | reverse tunnel: laptop keeps `ssh -R <sock>:<laptop-sock>` open to each grove; grove pushes into it | 5 | 2 | rejected |
| C | Tailscale SSH on the laptop (`tailscale set --ssh`) | 5 | 1 | rejected: it IS an inbound port |
| D | Taildrop (`tailscale file cp` → `tailscale file get`) | 3 | 4 | rejected: impossible here |
| E | hosted relay queue (ntfy.sh, a topic per seat) | 4 | 1 | rejected |
| F | relay via shared storage (s3, a git repo) both sides reach | 2 | 3 | rejected |

### A — laptop pulls (picked)

- the grove writes a text for an unreachable grove into a spool on its own disk; the laptop's tree daemon, on its pull tick, runs one `ssh <alias>` per registered grove that lists and reads its own spool dir, writes each `in` copy locally, then acks
- efficiency: one ssh round trip per grove per pull tick. `ControlMaster` + `ControlPersist` let later sessions reuse the master's network connection, per ssh_config(5), so a tick costs a channel open, not a handshake. latency = the pull cadence (15s chosen, F03)
- security: zero new listeners on either side. it rides the ssh as camper the supervisor already uses, over WireGuard-authenticated tailnet links. the new trust: the laptop accepts records a grove offers. the receiver's roster still gates them (`setPhoneInboxText` refuses a seat its tree lacks), and the extant payload schema parses them
- why not 5 on efficiency: polled, not pushed

### B — reverse tunnel

- ssh(1) `-R remote_socket:local_socket`: ssh opens a listen socket on the remote side, and forwards each connection to it over the secure channel
- efficiency: instant push, but one long-lived ssh session per grove, with reconnect logic, `StreamLocalBindUnlink` care for stale sockets, and a listener process on the laptop that the tunnel feeds
- security: the laptop runs a listener. any process as camper on the grove can write into it, a wider door than a file in camper's spool the laptop chooses to read. the laptop's attack surface grows by a long-lived accept loop
- rejected: more parts and a laptop listener, for latency texts between clones do not need

### C — Tailscale SSH on the laptop

- tailscale kb 1193: once `tailscale set --ssh` runs, Tailscale claims port 22 on the device's Tailscale IP
- that is inbound ssh on the laptop, the hazard the commander refuses. rejected by bound, not by grade

### D — Taildrop

- tailscale kb 1106: Taildrop cannot send to or from tagged nodes, and cannot send to devices owned by other users
- the grove is tagged; the laptop is a user's device. impossible on this tailnet

### E — hosted relay (ntfy.sh)

- docs.ntfy.sh: publish by HTTP PUT or POST; topic names are public, so a topic is safe only while unguessable
- text bodies (work orders, repo names) leave the tailnet for a third party, behind a topic name as the only secret. a self-host adds a server to run. rejected on security

### F — shared storage

- a bucket or a repo both sides reach: new credentials on every grove, a write per text, eventual reads, and storage to prune. no gain over A, whose storage is the grove's own disk

## .sources

- tailscale taildrop: https://tailscale.com/kb/1106/taildrop
- tailscale ssh: https://tailscale.com/kb/1193/tailscale-ssh
- openssh ssh(1) `-R`, `-O`: https://man.openbsd.org/ssh
- openssh ssh_config(5) `ControlMaster`, `ControlPersist`, `StreamLocalBindUnlink`: https://man.openbsd.org/ssh_config
- ntfy: https://docs.ntfy.sh/
- read via WebFetch; the bhrowser could not start on this grove (F01)
