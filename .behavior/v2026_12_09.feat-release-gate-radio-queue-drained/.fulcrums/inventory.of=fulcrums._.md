# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| `F1-gate-ships-at-the-seam-path-though-rhachet-never-links-it` | ship at `gates/git.release/`, dispatch the link fix to rhachet | clean | open | 60% |
| `F2-gate-is-a-mode-of-queue-get` | the gate execs `radio.task.queue get --when gate.release` and passes the seam flags through | clean | open | 75% |
| `F3-gate-reads-every-route-of-the-tree` | tree-wide read, not only the bound route | clean | open | 90% |
| `F4-a-refused-record-does-not-block` | only QUEUED records block; REFUSED and DELIVERED have left the queue | clean | open | 80% |
| `F5-no-seam-pin-needed` | the gate depends on the seam's contract text, not its code; tests call the gate direct | clean | open | 85% |
| `F7-the-gate-refuses-a-cwd-below-the-root` | in gate mode, `cwd` must be the worktree root, else exit 1; never cd, never guess | clean | open | 95% |
| `F8-husky-hook-changes-ride-the-worktree-not-this-route` | leave `.husky/*` as found; refute the two reviewer concerns on it; flag the `.eco/*` exemption drop to the human | clean | open | 70% |
| `F9-a-second-demo-org-where-the-per-org-meter-needs-two` | keep `surfbeat` in `[case4b]`: the per-org meter needs one allowed org and one blocked | clean | open | 75% |
| `F10-the-gate-guard-keeps-the-assert-prefix-of-its-cli-peers` | keep `assertRadioGateReleaseCall`: the rule exempts cli entry points, and two peer guards carry the prefix | clean | open | 80% |
| `F11-the-dispatches-ride-the-pr-body-not-a-gh-comment` | the two asks to the seam crew and rhachet go in the PR body; no gh comment is posted | clean | open | 70% |
| `F12-the-flag-unread-test-keeps-the-paved-data-driven-caselist` | keep the caselist frame of `getAllRadioQueueFlagsUnread.test.ts`; add this route's cases as entries | clean | open | 70% |
| `F13-the-unreadable-record-fix-line-loses-its-dangle` | cut `, in the shape named above` from the dao's unreadable-record fix line, and move its assertion and snapshot with it | clean | open | 65% |
| `F14-the-amend-journey-stays-in-integration` | keep the `set --auth as-human` journey in integration; acceptance snaps its fix line only | clean | open | 60% |
| `F6-a-mis-wired-seam-call-exits-1` | in gate mode, an unread seam flag, or one with a value outside its set, is a malfunction, not a refusal; an absent one is fine | clean | open | 80% |
