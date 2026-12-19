# wish: one tmux server per org, so one wedged org cannot stall another

follow-up of the directive-budget-freeze pr (fulcrum F19). tree for the director seat to sprout:
`feat/per-org-duct-sockets`. the director seat cuts the tree from this wish.

## .the outcome

each org's ducts live on that org's own tmux server. a wedge, a thrash, or a choke on one org's
server leaves every other org's ducts live and quick to reply.

- one socket per org: `tmux -L duct-org-<org>`
- the crew start path births the server of its org, and it is born with its open-file limit lifted
  (already in the directive-budget-freeze pr, in `__duct_new_session`)
- every reader of a duct asks the socket of the org of that duct, never the grove default

## .why it is not in the directive-budget-freeze pr

the writer and every reader of a duct move together. a writer alone would orphan live crews from
their readers. the pr lands what lets the choke of 2026-12-06 not recur on one server: each server a
crew start path births runs at its hard open-file limit, and the stow sweep closes the session of
each seat it stows.

## .the writer

- `src/domain.roles/supervisor/skills/work/ductwork.life.sh` — the `duct.open` path births the
  session, local and ssh forms. it passes `-L duct-org-<org>` through the seam below

## .the readers, by path

each reads or acts on a duct session, and each asks the socket of the org of the duct:

1. `src/domain.roles/supervisor/skills/work/ductwork.io.sh` — has-session, send-keys, capture-pane
2. `src/domain.roles/supervisor/skills/work/ductwork.pane.sh` — display-message
3. `src/domain.roles/supervisor/skills/work/ductwork.host.sh` — list-sessions, local and ssh forms;
   across orgs it asks each org socket and unions the replies
4. `src/domain.roles/supervisor/skills/work/ductwork.uri.sh` — the ssh has-session probe
5. `src/domain.roles/supervisor/skills/work/crewwork.resume.sh` — has-session, kill-session
6. `src/domain.roles/supervisor/skills/work/crewwork.stow.sh` — `__stow_tmux_bounded`, the
   has-session and kill-session of the sweep
7. `src/domain.roles/supervisor/skills/work/termwork.sh` — attach and has-session, both ssh forms
8. `src/domain.roles/supervisor/skills/duct.send.sh` — has-session, send-keys, capture-pane, which
   call `tmux` direct, so they skip the seam today

found beside them, same change:

- `src/domain.roles/supervisor/skills/duct.audit.sh` — `TMUX_BIN` reads the one socket
- `src/domain.roles/supervisor/skills/git.grove.auth.sh` — `TMUXC` and the auth session it births;
  not a crew start path, so it keeps the default server unless the human rules otherwise

## .the seam

one function picks the socket of a session, in `ductwork.sh` beside `__duct_tmux`:

- the registry records the socket of each duct at open
- a duct with no recorded socket reads from the default server (every crew open today)
- `__duct_tmux` and `__duct_tmux_cmd` take the session or the org and emit the socket flag
- no reader names a socket by hand, so the eight readers and the two above change by the seam alone

## .the clamp

two orgs on a scratch box give two servers; stop one, the other replies at once.

- open one duct for org A and one for org B on a scratch box
- assert two tmux servers run, one per `duct-org-<org>` socket
- stop the server of org A, then run `duct.read` and `duct.send` on the duct of org B
- assert org B replies at once, inside one second, and org A reports its duct gone
- red without the per-org socket: one server dies, both ducts go

a second clamp: a wedged socket for org A (a path that never replies) leaves the resume of a seat
of org B instant.

## .what extant crews do on their next restart

- an extant crew has no recorded socket, so every reader asks the default server, and the crew keeps
  its path as it is today
- on its next restart (stow then resume, or a reboot of the duct), the crew start path births the
  session on the `duct-org-<org>` socket and records that socket in the registry
- from then on every reader asks the org socket for that duct
- a grove runs both kinds at once until the last extant crew restarts; the default server drains as
  they move, and no crew is cut over by force

## .what this wish does not ask

- no change to the stow bounds, the shields, or the directive budget
- no cut of the tree: the director seat sprouts it
