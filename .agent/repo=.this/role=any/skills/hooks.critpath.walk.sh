#!/usr/bin/env bash
######################################################################
# .what = walk the critical paths of the behaver boot hook and the
#         dispatcher stop hook through the BUILT package, as a seat would,
#         and print each command beside its real output and exit code
#
# .why  = a change to either hook owes a pasted runthrough (verification
#         stones grade a session, never a claim); one call walks them all
#         in a scratch project, so no record lands in a real worktree
#
# usage:
#   hooks.critpath.walk.sh            # build first: npm run build
#
# paths walked:
#   1. unbound boot          → silent, exit 0
#   2. bound boot            → the node read's context (this worktree)
#   3. clean stop            → silent, exit 0
#   4. a record queued 40 min → blocked, exit 2, the fix named
#   5. the ask recorded by `set` → the stop passes, the ask on its line
#   6. a half pair (`--ask` alone) → refused, exit 2, the fix named
#   7. the record settles    → silent, exit 0
#
# guarantee:
#   - writes only under .temp/hooks.critpath.walk/ (scratch project + home)
#   - reads dist/; an absent build fails loud with the fix
#   - exit 0 = every path walked (each path's own exit is printed, not judged)
#   - exit 2 = run outside this repo, or no build
######################################################################
set -uo pipefail

# rhachet passes these; ignore them
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role) shift 2 ;;
    -h|--help)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "$0"
      exit 0 ;;
    *) echo "✋ ConstraintError: unknown argument '$1'" >&2; exit 2 ;;
  esac
done

PKG="$(git rev-parse --show-toplevel)" || { echo "✋ ConstraintError: run inside the rhachet-roles-bhuild repo" >&2; exit 2; }
BOOT="$PKG/dist/domain.roles/behaver/inits/claude.hooks/sessionstart.boot-behavior.sh"
STOP="$PKG/dist/domain.roles/dispatcher/inits/claude.hooks/stop.radio-held-reminder.sh"
CLI="$PKG/dist/contract/cli/index.js"
[[ -f "$BOOT" && -f "$STOP" && -f "$CLI" ]] || { echo "✋ ConstraintError: no build in dist/; fix: npm run build" >&2; exit 2; }

SCRATCH="$PKG/.temp/hooks.critpath.walk"
rm -rf "$SCRATCH"
mkdir -p "$SCRATCH/proj" "$SCRATCH/home"
cd "$SCRATCH/proj" || exit 2
git init -q .
export HOME="$SCRATCH/home"
KEY=b1b2c3d4e5f60099
RECORD=".behavior/.radio/record.$KEY.json"
QUEUE="node -e 'import(\"$CLI\").then(m => m.cli.radioTaskQueue())' --"

# echo a command, run it, echo its exit code
# .note = stderr merges into stdout: a block or refusal lives on stderr, and rhx shows a
#         skill's stderr only when the skill itself fails, which a walk never does
show() {
  echo
  echo "\$ $1"
  bash -c "$1" 2>&1
  echo "> exit $?"
}

echo "=== path 1: an unbound boot (no .behavior) ==="
show "bash $BOOT"

echo
echo "=== path 2: a bound boot (this worktree) ==="
( cd "$PKG" && show "bash $BOOT | head -n 6" )

echo
echo "=== path 3: a clean stop (no record) ==="
show "bash $STOP"

echo
echo "=== path 4: a record queued 40 min, upstream:access ==="
mkdir -p .behavior/.radio/.held
cat > "$RECORD" <<EOF
{
  "key": "$KEY",
  "kind": "create",
  "repo": { "owner": "sandpine", "name": "svc-lessons" },
  "exid": null,
  "title": "book-a-lesson reminder",
  "description": "remind the surfer a day before the lesson",
  "status": null,
  "via": "gh.issues",
  "auth": null,
  "idem": null,
  "heldSeq": 1,
  "recordStatus": "QUEUED",
  "reason": "upstream:access",
  "deliveredExid": null,
  "ownerSeat": "seat1"
}
EOF
printf '{"heldAt":"%s"}' "$(date -u -d '40 minutes ago' +%Y-%m-%dT%H:%M:%SZ)" > ".behavior/.radio/.held/$KEY.json"
show "bash $STOP"

echo
echo "=== path 5: the seat records the ask, then stops ==="
show "$QUEUE set --uuid $KEY --awaiting-human commander --ask bulletin:grant-issues-write"
show "bash $STOP"

echo
echo "=== path 6: a half pair is refused ==="
show "$QUEUE set --uuid $KEY --ask bulletin:x"

echo
echo "=== path 7: the record settles, then the seat stops ==="
sed -i 's/"recordStatus": "QUEUED"/"recordStatus": "DELIVERED"/; s/"deliveredExid": null/"deliveredExid": "1"/' "$RECORD"
show "bash $STOP"
