# F19 — one tmux server per grove, not one per org, in this round

- **fork:** a tmux server per org, so a wedged server of one org cannot blind the sweep of
  another · the one server per grove that the duct layer runs today
- **taken:** the one server. a per-org server moves every duct, every `rhx clone` call, and every
  reboot path onto a new socket name, which is a change to the duct layer and not to this feature
- **why:** the sweep already halts on a wedged server and says so (clamp `[case9]`), so the
  blind is loud, never silent
- **rework:** dirty. callers of the duct layer would harden against the one socket; caught as a
  dream for a wisher call
- **confidence:** 55%
- **where:** `.dream/v2026_12_07.feat.per-org-tmux-servers.md`
- **verdict:** deferred; awaits the wisher
