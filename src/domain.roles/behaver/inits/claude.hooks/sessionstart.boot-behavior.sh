#!/usr/bin/env bash
######################################################################
# .what = inject bound behavior context on session start
#
# .why  = agent starts with full awareness of current behavior
#
# .note = SessionStart hooks run on both session start AND compaction
#         this means behavior context is re-injected after context
#         is summarized, keeping the agent aligned.
#
# .how  = 1. glob `.behavior/*/.bind/*.flag` from cwd, dot-named dirs included (a builtin, no fork)
#         2. no flag => exit 0, silent: with no flag file there is no bind,
#            whatever the branch, so the node read would print naught
#         3. any flag (even another branch's) => the node read, so every
#            bound, multi-bound, and malfunction verdict is its own
#
# guarantee:
#   ✔ exits 0 silently if branch not bound (unbound = normal work)
#   ✔ an unbound start forks naught: one bash process, no node
#   ✔ exits 0 with a warn if multiple bindings (don't block session)
#   ✔ never blocks session start (exit 0 always)
######################################################################

# note: no set -e because we must exit 0 always
set -uo pipefail

# skip the node start where no bind flag exists; dotglob, since the node read takes every dir
# under .behavior, dot-named ones included
shopt -s nullglob dotglob
BIND_FLAGS=(.behavior/*/.bind/*.flag)
(( ${#BIND_FLAGS[@]} == 0 )) && exit 0
shopt -u nullglob dotglob

# delegate to TypeScript implementation via package export
node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.bootBehavior())" -- "$@" || exit 0
