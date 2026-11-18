#!/usr/bin/env bash
######################################################################
# .what = push a task to a radio channel
#
# .why  = enables task broadcast to distributed work queues
#         - supports gh.issues and os.fileops channels
#         - creates new tasks or updates via exid
#         - handles status transitions (QUEUED → CLAIMED → DELIVERED)
#         - idempotent via findsert/upsert modes
#
# usage:
#   radio.task.push.sh --via gh.issues --into @this --title "..." --description "..."
#   radio.task.push.sh --via gh.issues --into owner/repo --title "..." --description "..."
#   radio.task.push.sh --via os.fileops --into @this --exid 123 --status CLAIMED
#   radio.task.push.sh --via gh.issues --into owner/repo --exid 599 --status CLAIMED --auth as-human
#   radio.task.push.sh --via gh.issues --into @this --title "..." --description "..." --idem upsert
#   echo "detailed task" | radio.task.push.sh --via gh.issues --into @this --title "..." --description @stdin
#   cat spec.md | radio.task.push.sh --via gh.issues --into @this --title "feat: add X" --description @stdin
#
# options:
#   --via       channel: gh.issues or os.fileops (required)
#   --into      target repo: @this (current git repo) or owner/name (required)
#   --title     task title (required for new tasks)
#   --description  task description (required for new tasks; use @stdin to read from pipe)
#   --exid      external id for updates
#   --status    task status: QUEUED, CLAIMED, DELIVERED
#   --idem      idempotency mode: findsert or upsert
#   --auth      as-ehmpath | as-ehmpath-via-keyrack | as-ehmpath-via-ambient | as-human
#               | as-robot:via-keyrack(owner) | as-robot:env(VAR) | as-robot:shx(cmd)
#   --promise   task-to-public-repo-is-anonymized (text into a public repo needs it)
#   --help, -h  show usage and exit
#
# guarantee:
#   - records every push first, into $route/.radio/ (or .behavior/.radio/ if unbound)
#   - a push that radio.uses blocks is held QUEUED (exit 2), never lost
#   - the next push that gets through delivers the held backlog first, oldest first
#   - text into a public repo sends naught without --promise: dropped, exit 2, nudged
#   - validates required args (--via, --into, --title/--description or --exid)
#   - enforces lifecycle order on status transitions
#   - creates backups on edit
#   - fail-fast on errors
######################################################################

set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.radioTaskPush())" -- "$@"
