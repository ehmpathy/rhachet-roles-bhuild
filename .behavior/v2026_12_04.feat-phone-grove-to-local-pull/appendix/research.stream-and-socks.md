# research v2 — why a tether, why one exchange per laptop, why the rhachet socks

each claim below carries one tag:

- **[read]** a source fetched this round
- **[brief]** a rhachet brief on the uncommitted tree `beav/feat-mech-budgets-quarantine-via-daemon-framework`; its design may move
- **[mine]** a judgment, no source

## .the decisions, and what each rests on

| # | decision | rests on |
|---|---|---|
| D1 | the 15s poll goes; a long-lived outbound tether replaces it | C1, C2 |
| D2 | one exchange process per laptop, not one tether per tree | C3, C4 |
| D3 | the grove blocks on its own spool dir, and a scan follows any lost event | C5, C6 |
| D4 | the tether redials on a dead line, and a scan follows every redial | C7 |
| D5 | the spool, the ack, the per-tree marker, and the refusals stay as built | C8, C9 |
| D6 | the laptop's last step is a sock event, keyed by the text uuid | C10, C11, C12 |
| D7 | the exchange is a keep, a publisher, never a role-built listener | C13, C14 |
| D8 | no network listener is added; the local socket is owner-only | C15, C16 |
| D9 | until their tree ships, a `pnpm patch` of rhachet adds the behavior their briefs name | C17 |

## .the claims

### C1 — the rhachet design names a poll a defect **[brief]**

- `rule.forbid.adhoc-daemons` lists `while true; do …; sleep N; done` in a skill as the strongest cue
- a keep whose `why` says it polls on a clock is "not a keep; a cron"
- the 15s timer costs one ssh exec per grove per tree per tick, around the clock, and delivery waits up to one tick **[mine]**

### C2 — a tether makes idle cost near zero and delivery immediate **[mine]**

- the line stays open; the grove writes to it on an event, so no process wakes on a clock
- rhachet's own slack example has this shape: a keep holds the slack socket-mode feed open, so a mention reaches the tree in seconds **[brief]** `howto.feed-a-sock.example=slack`
- the laptop still dials out, so the bound is kept: no inbound port, outbound ssh only

### C3 — a tether per tree per grove grows with trees × groves, and the session cap bites **[read]**

- sshd `MaxSessions` caps open sessions per network connection; the default is 10. https://man.openbsd.org/sshd_config
- ssh_config `ControlMaster` lets many sessions ride one connection, and each still costs a slot and a grove-side process. https://man.openbsd.org/ssh_config
- a laptop with more than 10 trees on one grove, each with its own tether, runs out of slots on that grove's one shared connection
- one tether per grove per laptop uses one slot per grove connection, and does not grow with trees or with groves, since the cap is per connection

### C4 — one exchange per laptop is a findsert of the tethers **[brief]** + **[mine]**

- the exchange owns the tethers; a tree never opens one
- a second exchange on the same laptop would double every tether, so a start finds the live one first
- rhachet's keep rule gives this directly: one node per launcher, and past `proc.live` the new copy is killed. `catalog.of=mech.kind=keep`

### C5 — the grove blocks on a local event, never on a clock **[read]**

- inotify(7) reports file events on the local disk; the spool is on the grove's own disk. https://man7.org/linux/man-pages/man7/inotify.7.html
- the same page: inotify misses events on network filesystems, so a spool on a network mount is out of scope, and the tether refuses to start there
- `inotifywait` is **absent** on this grove **[probe]** (`which` finds `systemctl`, not `inotifywait`); the local `stat` of the dir each second is the default, and it costs no network traffic. other groves are unverified

### C6 — inotify loses events under load, so a scan is the truth **[read]**

- the same page: the queue has a cap, excess events are dropped, and an `IN_Q_OVERFLOW` event marks the loss
- watches are capped per real user, so the tether sets one watch per tree dir, never one per entry
- so the tether treats an event as a hint and the dir as the record: it scans at start, after each overflow, and after each redial

### C7 — a half-open line looks alive, so keepalive and redial are owed **[read]**

- ssh_config `ServerAliveInterval` sends a probe when the server is silent; with `ServerAliveCountMax`, ssh drops the session after the probes go unanswered. https://man.openbsd.org/ssh_config
- sshd `ClientAliveInterval` defaults to 0, so the server sends no probe unless set; the laptop's side must probe. https://man.openbsd.org/sshd_config
- a remote reader that is a loop which never reads its stdin does not see a closed line. a write to a closed pipe fails, so the reader writes a heartbeat every 30s and exits on the first failed write; a vanished laptop then leaves no grove process for more than 30s **[mine]**, to be proven by a clamp

### C8 — a tether drops, so delivery is at least once, and the receiver dedupes by id **[brief]** + **[mine]**

- the spool entry is deleted only after the laptop acks it, and the ack is sent only after the entry is on disk there; a drop between the two offers the entry again
- the phone already findserts by (uuid, way) in `setPhoneInboxText`, so a repeat is absorbed
- a sock's ledger does the same alone: an `id` already in the ledger replies `repeat`, exit 0. `catalog.of=mech.kind=sock`
- the idempotent-consumer answer to at-least-once is standard; Helland, "Idempotence Is Not a Medical Condition", ACM Queue 2012. **not read: the page returned 403**

### C9 — the withdraw boundary and the refusals do not depend on the wake-up **[mine]**

- the per-tree `.puller` marker is touched when an entry is read, and the grove marker proves a route; both are effects of a read, so a tether that reads touches them the same way
- the refusal at send, and `was already pulled by <grove>`, stay as shipped in this branch

### C10 — a sock is the paved local hand-off **[brief]**

- a sock is a unix socket a role declares, with a trigger that runs a skill for each event set into it; rhachet owns the socket, the ledger, and the run. `catalog.of=mech.kind=sock`
- a role-built local listener is forbidden: a skill that binds a socket for local senders should declare a sock instead. `rule.forbid.adhoc-daemons`
- so the central local socket where each tree is reached is rhachet's sock, and no code of ours binds it

### C11 — the sock's reply is our ack **[brief]**

- `{"kept":"<id>"}` or `{"repeat":"<id>"}` with exit 0 means the event is in the ledger, on disk; a feeder may delete the upstream message on any exit 0
- `{"refused":"<reason>"}` with exit 2 means the caller fixes it first. `howto.feed-a-sock._.md`
- publisher rule 2: ack or delete upstream only after `set` exits 0; that is the order C8 asks for

### C12 — the sock's address fits a text **[brief]**

- `--into-sock <slug> --for-tree <dir>` reaches another tree on this box; `--for-clone @:<clone>` reaches a clone's copy
- a copy with no live actor that carries the role is refused, exit 2, with the copies that exist; that is the absent-seat refusal, which the phone mirrors back to the sender as REFUSED
- publisher rule 1: take the `id` from the upstream item, never from the delivery; the id is the text uuid

### C13 — a long-lived process is legal only as a declared keep **[brief]**

- a process that outlives its run is legal only as a declared keep; one that keeps an upstream feed open and sets each event into a sock is a publisher. `rule.forbid.adhoc-daemons`
- the exchange is that publisher
- a keep owes a `what` (its command), a `why`, and a budget of `pute.cores`, `pute.ram`, `proc.pids`, and `proc.live`

### C14 — the across-groves example names this phone as the cross-box leg **[brief]**

- `howto.feed-a-sock.example=across-groves`: a clone on box a texts a clone on box b through `rhx phone.text set --into phone://grove=<b>/tree=<t>/clone=<c>`
- rhachet never binds a socket across boxes, opens a network port for a sock, or forwards an event from one box to another
- so the tether is ours to build, and the sock is theirs

### C15 — a unix socket adds no inbound network port **[read]**

- unix(7): a connect to a tether socket on Linux needs write permission on the socket, so mode 0600 admits its owner alone. https://man7.org/linux/man-pages/man7/unix.7.html
- no sock binds a network port **[brief]** `catalog.of=mech.kind=sock`

### C16 — a socket path has a length cap **[read]**

- unix(7): `sun_path` is 108 bytes on Linux, and as short as 92 on some systems
- rhachet binds and connects through the socket's dir, so a deep path stays under the cap **[brief]**
- the phone already moved its ssh control socket to `~/.ssh` for the same cap (F08)

### C17 — the patch is a bridge, and evidence for their crew **[brief]** + **[mine]**

- their tree has briefs and no shipped code for socks, keeps, or `rhx roles socks event set`
- a patch of the rhachet package in this repo adds the behavior the briefs name, so our tests run on the contract now
- at each gap in the briefs, the patch records what it assumed, so the rhachet crew reads a worked use of the contract; the plan is `evidence.sock-contract-patch.md`

## .what this does not claim

- no source says one exchange per laptop is right; D2 is a judgment from C3 and C4
- the resource figures in the vision are estimates, to be measured at the live proof
- the rhachet tree is uncommitted; a brief that moves moves D6, D7, and D9 with it

## .sources

- openssh ssh_config(5): https://man.openbsd.org/ssh_config **[read]**
- openssh sshd_config(5): https://man.openbsd.org/sshd_config **[read]**
- inotify(7): https://man7.org/linux/man-pages/man7/inotify.7.html **[read]**
- unix(7): https://man7.org/linux/man-pages/man7/unix.7.html **[read]**
- Helland, Idempotence Is Not a Medical Condition, ACM Queue 2012: https://queue.acm.org/detail.cfm?id=2187821 **[403, not read]**
- rhachet tree `beav/feat-mech-budgets-quarantine-via-daemon-framework`, briefs under `.agent/repo=.this/role=any/briefs/behavior/`: `rule.forbid.adhoc-daemons`, `catalog.of=mech.kind=keep`, `catalog.of=mech.kind=sock`, `howto.feed-a-sock._`, `howto.feed-a-sock.example=across-groves`, `howto.feed-a-sock.example=slack` **[brief]**
- v1 research for options B–F, still true: `research.transport-options.md`
