# F41 — the boot clash and other-branch cases stay at integration, not repeated at acceptance

- **the fork**: the 5.3 snapshot-coverage lane (i004, nitpick 2) asked the S1 acceptance walk to also cover the multi-bind clash and the other-branch bind flag
- **taken**: they stay at integration. the acceptance walk proves the wire: `init` binds a command, and that command runs as claude runs it, silent when unbound and with context when bound. the clash and the other-branch flag are branches inside the hook's own read, after the wire. boot integration `[case2]` and `[case4]` run the real hook over each branch and pin its bytes equal to the node read. a third acceptance variant would cross the same wire again
- **rework**: clean. each case is one more `when` in `blackbox/role=behaver/role.init.acceptance.test.ts` `[case3]`, plus a snap
- **confidence**: 80%. the reviewer graded it a nitpick, and the integration snaps already pin the bytes
- **where**: `blackbox/role=behaver/role.init.acceptance.test.ts` `[case3]`, the boot hook integration suite `[case2]` and `[case4]`
- **verdict**: open for council
