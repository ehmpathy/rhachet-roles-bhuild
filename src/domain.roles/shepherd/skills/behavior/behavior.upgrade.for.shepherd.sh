#!/usr/bin/env bash
######################################################################
# .what = upgrade a behavior for the shepherd: its tasks ship by
#         other crews, in parallel, so the route sees the whole and
#         decomposes it for them
#
#         run by `rhx decomposition.init --via shepherd` (role decomposer)
#         see define.decomposition-via · define.shepherd-behavior
#
# .why  = the brain learns its seat from the stones it reads. a plain
#         route tells it to build, so it builds. this tells three stones
#         what a shepherded route owes instead:
#         - vision:    the big picture across every repo, prepared to
#                      decompose into concurrent shippables
#         - blueprint: how every contract connects, and how each solves
#                      the problem within itself and between its peers
#         - roadmap:   declare the entaskments, and boot the roadmap visual
#         and the roadmap guard gains the approved? judge, so a sponsor
#         approves the roadmap before any task is sprouted; each guard on
#         a smaller brain drives on opus, since a gate here reads every
#         crew's seams (rule.require.shepherd-routes-drive-on-opus). every
#         other stone stays as the route wrote it
#
# usage:
#   rhx behavior.upgrade.for.shepherd                                       # plan, on the bound route
#   rhx behavior.upgrade.for.shepherd --mode apply                          # apply, on the bound route
#   rhx behavior.upgrade.for.shepherd --route .behavior/v2026_11_20.x --mode apply
#
# options:
#   --route   route dir (default: the route bound to this branch)
#   --mode    plan | apply (default: plan)
#
# guarantee:
#   - writes only the shepherd block at the end of the vision, blueprint,
#     and roadmap stones; the approved? judge on the roadmap guard; and
#     the brain line of a guard on a brain smaller than opus. never
#     deletes a stone, never edits any other line it did not write
#   - converge: a marked block whose text differs from this version is
#     replaced; a marked block on any other stone, or a marked self-review
#     on the roadmap guard, from a prior version, is removed
#   - idempotent: a second run finds naught to do
#   - plan by default; apply writes each file and reads it back
#   - exit 0 = done, 1 = malfunction, 2 = constraint
#
# note:
#   - `rhx route.guard.upgrade` rewrites a guard from its template; rerun
#     this skill after an upgrade
######################################################################

set -euo pipefail

# .what = the marker each block carries, so a rerun finds it
MARKER='behavior.upgrade.for.shepherd'

# .what = the brain each guard of a shepherd route drives on, unless it already drives on opus
BRAIN='claude-opus-5-5[1m]'

# parse args
ROUTE=""
MODE="plan"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --route|--mode)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: use one of --route <dir>, --mode plan|apply, --help" >&2
        exit 2
      fi
      if [[ "$1" == "--route" ]]; then ROUTE="$2"; else MODE="$2"; fi
      shift 2 ;;
    --help|-h|help)
      awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"
      exit 0
      ;;
    # rhachet passes these through to every skill; ignore them
    --) shift ;;
    --skill|--repo|--role) shift 2 ;;
    *)
      echo "✋ ConstraintError: unknown arg $1" >&2
      echo "   └─ fix: use one of --route <dir>, --mode plan|apply, --help" >&2
      exit 2
      ;;
  esac
done

# reject an unknown mode
if [[ "$MODE" != "plan" && "$MODE" != "apply" ]]; then
  echo "✋ ConstraintError: --mode must be plan or apply, got '$MODE'" >&2
  echo "   └─ fix: rhx behavior.upgrade.for.shepherd --mode plan  (or --mode apply)" >&2
  exit 2
fi

# find the bound route when none is named
if [[ -z "$ROUTE" ]]; then
  BRANCH="$(git rev-parse --abbrev-ref HEAD)"
  FLAG_NAME=".bind.${BRANCH//\//.}.flag"
  shopt -s nullglob dotglob
  FLAGS=( .behavior/*/.route/"$FLAG_NAME" .route/*/.route/"$FLAG_NAME" )
  shopt -u nullglob dotglob
  if [[ ${#FLAGS[@]} -eq 0 ]]; then
    echo "✋ ConstraintError: no route is bound to branch $BRANCH" >&2
    echo "   └─ fix: pass --route <dir>, or bind one: rhx route.bind.set --route <dir>" >&2
    exit 2
  fi
  if [[ ${#FLAGS[@]} -gt 1 ]]; then
    echo "✋ ConstraintError: more than one route is bound to branch $BRANCH" >&2
    echo "   └─ fix: pass --route <dir>" >&2
    exit 2
  fi
  ROUTE="$(dirname "$(dirname "${FLAGS[0]}")")"
fi
ROUTE="${ROUTE%/}"

# reject a route that does not exist, or is not a behaver route
if [[ ! -d "$ROUTE" ]]; then
  echo "✋ ConstraintError: route not found at $ROUTE" >&2
  echo "   └─ fix: pass --route <dir> of an extant route; rhx route.bind.get shows the bound one" >&2
  exit 2
fi
if [[ ! -f "$ROUTE/4.1.roadmap.stone" ]]; then
  echo "✋ ConstraintError: no roadmap stone at $ROUTE/4.1.roadmap.stone" >&2
  echo "   └─ fix: pass --route of a behaver route, the kind rhx init.behavior makes; this one has no roadmap" >&2
  exit 2
fi

######################################################################
# the blocks, one per stone the shepherd owns
######################################################################

# .what = the stones that carry a shepherd block, and the kind of each
STONE_VISION="1.vision.stone"
STONE_BLUEPRINT="3.3.1.blueprint.product.stone"
STONE_ROADMAP="4.1.roadmap.stone"

# .what = the shepherd block for the vision stone
genBlockVision() {
  cat <<'EOF'

<!-- behavior.upgrade.for.shepherd -->
## shepherded — added by `rhx behavior.upgrade.for.shepherd` (role=shepherd)

this is the surbehavior: it will be decomposed, and other crews ship its tasks, in parallel. so the
vision's objective is the big picture across every repo it touches:

- what changes in each repo
- how the repos meet, and what crosses between them
- what can ship at once, and what must wait on another

see it whole, so it can be decomposed into concurrent shippables. this route builds none of it.
see define.decomposition-via (role=decomposer)
EOF
}

# .what = the shepherd block for the blueprint stone
genBlockBlueprint() {
  cat <<'EOF'

<!-- behavior.upgrade.for.shepherd -->
## shepherded — added by `rhx behavior.upgrade.for.shepherd` (role=shepherd)

blueprint the contracts, for the crews that will ship them:

- every contract the behavior crosses, and how they connect: the seam each pair meets at, and what
  crosses it
- within each contract: how it solves its part of the problem, in its own repo
- between contracts: how together they solve the whole, so no task waits on a seam no one declared

a crew should be able to start from its contract and its seams alone.
EOF
}

# .what = the shepherd block for the roadmap stone
genBlockRoadmap() {
  cat <<'EOF'

<!-- behavior.upgrade.for.shepherd -->
## shepherded — added by `rhx behavior.upgrade.for.shepherd` (role=shepherd)

the objective is to declare the entaskments: cut the blueprint into tasks that other crews ship in
parallel, as the decomposer teaches (define.entaskment · howto.decompose-into-a-tasktree):

- one task per repo, per pull, per release; each one earns its place
- slugs `M$N.$M.$O[FB]`; each task waits only on lower numbers
- each task names its repo, its slice of the blueprint, its waits, and how its crew proves it done

then boot the roadmap visual (howto.render-a-roadmap):

- write `$route/appendix/roadmap.content.v<year>.<month>.<day>.n001.json`, dated today
- render it: `rhx roadmap.render.set --content <content> --into <html>`
- look at it before you arrive: `rhx roadmap.render.get --open`
EOF
}

# .what = print a file with its marked block removed: the marker to the end, and the blank line before it
stripBlock() {
  awk -v marker="<!-- $MARKER -->" '
    { line[NR] = $0 }
    $0 == marker && !m { m = NR }
    END {
      last = m ? m - 1 : NR
      if (m && last > 0 && line[last] == "") last--
      for (i = 1; i <= last; i++) print line[i]
    }' "$1"
}

# .what = print a guard with its marked self-reviews removed
stripGuardReviews() {
  awk -v marker="    # $MARKER" '
    $0 == marker { skip = 1; next }
    skip && /^    - slug: shepherd-/ { next }
    skip && /^      / { next }
    { skip = 0; print }' "$1"
}

######################################################################
# plan the changes
######################################################################

# .what = one planned change per line: <action>|<file>|<kind>
CHANGES=()
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

# plan the block on one owned stone: set it when the file differs from its desired text
planOwned() {
  local file="$1" kind="$2" desired="$WORK_DIR/$2.desired"
  if [[ ! -f "$file" ]]; then return 0; fi
  stripBlock "$file" > "$desired"
  case "$kind" in
    vision) genBlockVision >> "$desired" ;;
    blueprint) genBlockBlueprint >> "$desired" ;;
    roadmap) genBlockRoadmap >> "$desired" ;;
  esac
  if cmp -s "$file" "$desired"; then return 0; fi
  CHANGES+=("set|$file|$kind")
}
planOwned "$ROUTE/$STONE_VISION" vision
planOwned "$ROUTE/$STONE_BLUEPRINT" blueprint
planOwned "$ROUTE/$STONE_ROADMAP" roadmap

# every other stone: strip a block a prior version wrote
shopt -s nullglob
for STONE_FILE in "$ROUTE"/*.stone; do
  case "$(basename "$STONE_FILE")" in
    "$STONE_VISION"|"$STONE_BLUEPRINT"|"$STONE_ROADMAP") continue ;;
  esac
  if grep -q -- "<!-- $MARKER -->" "$STONE_FILE"; then CHANGES+=("strip|$STONE_FILE|other"); fi
done

# every guard that names a brain smaller than opus: lift it to opus
# the roadmap guard, beside its brain: the approved? judge, and strip the self-reviews a prior version wrote
GUARD_FILE="$ROUTE/4.1.roadmap.guard"
for GUARD in "$ROUTE"/*.guard; do
  if grep -q '^brain: ' "$GUARD" && ! grep -q '^brain: claude-opus-' "$GUARD"; then CHANGES+=("brain|$GUARD|guard"); fi
  if [[ "$GUARD" != "$GUARD_FILE" ]]; then continue; fi
  if ! grep -q -- '--mechanism approved?' "$GUARD"; then CHANGES+=("judge|$GUARD|roadmap"); fi
  if grep -qx -- "    # $MARKER" "$GUARD"; then CHANGES+=("unreview|$GUARD|roadmap"); fi
done
shopt -u nullglob

# a roadmap stone with no guard gains one, with that judge
if [[ ! -f "$GUARD_FILE" ]]; then CHANGES+=("judge|$GUARD_FILE|roadmap"); fi

######################################################################
# report the plan
######################################################################

echo "🦫 oh, behave!"
echo ""
echo "🏮 behavior.upgrade.for.shepherd --mode $MODE"
echo "   ├─ route: $ROUTE"
if [[ ${#CHANGES[@]} -eq 0 ]]; then
  echo "   └─ already shepherded: vision, blueprint, and roadmap carry their blocks; naught to do"
  exit 0
fi
echo "   ├─ changes"
for i in "${!CHANGES[@]}"; do
  IFS='|' read -r ACTION FILE KIND <<< "${CHANGES[$i]}"
  BRANCH_GLYPH="├─"
  if [[ $i -eq $(( ${#CHANGES[@]} - 1 )) ]]; then BRANCH_GLYPH="└─"; fi
  case "$ACTION" in
    set)
      # + adds a block the stone lacks; ~ replaces one a prior version wrote
      SIGN="+"
      if grep -q -- "<!-- $MARKER -->" "$FILE"; then SIGN="~"; fi
      echo "   │  $BRANCH_GLYPH $(basename "$FILE"): $SIGN the shepherd block for $KIND" ;;
    strip) echo "   │  $BRANCH_GLYPH $(basename "$FILE"): - the shepherd block; only vision, blueprint, and roadmap carry one" ;;
    brain) echo "   │  $BRANCH_GLYPH $(basename "$FILE"): ~ drives on opus" ;;
    judge) echo "   │  $BRANCH_GLYPH $(basename "$FILE"): + the approved? judge, so a sponsor approves the roadmap" ;;
    unreview) echo "   │  $BRANCH_GLYPH $(basename "$FILE"): - the shepherd self-reviews of a prior version" ;;
  esac
done

# stop in plan mode
if [[ "$MODE" == "plan" ]]; then
  echo "   └─ plan only; rerun with --mode apply to write it"
  exit 0
fi

######################################################################
# apply the changes
######################################################################

# .what = the judge line, in the form the behaver templates use
JUDGE_LINE='  - $rhachet run --repo bhrain --skill route.stone.judge --mechanism approved? --stone $stone --route $route'

# write one file via a temp file, then swap it in
TMP_FILE="$WORK_DIR/tmp"
for CHANGE in "${CHANGES[@]}"; do
  IFS='|' read -r ACTION FILE KIND <<< "$CHANGE"
  case "$ACTION" in
    set) cp "$WORK_DIR/$KIND.desired" "$FILE" ;;
    strip)
      stripBlock "$FILE" > "$TMP_FILE"
      cp "$TMP_FILE" "$FILE"
      ;;
    brain)
      awk -v brain="$BRAIN" '/^brain: / { print "brain: " brain; next } { print }' "$FILE" > "$TMP_FILE"
      cp "$TMP_FILE" "$FILE"
      ;;
    judge)
      if [[ ! -f "$FILE" ]]; then
        printf '# guard for the roadmap stone\njudges:\n%s\n' "$JUDGE_LINE" > "$TMP_FILE"
      elif grep -q '^judges:' "$FILE"; then
        awk -v line="$JUDGE_LINE" '{ print } /^judges:/ && !done { print line; done = 1 }' "$FILE" > "$TMP_FILE"
      else
        cat "$FILE" > "$TMP_FILE"
        printf '\njudges:\n%s\n' "$JUDGE_LINE" >> "$TMP_FILE"
      fi
      cp "$TMP_FILE" "$FILE"
      ;;
    unreview)
      stripGuardReviews "$FILE" > "$TMP_FILE"
      cp "$TMP_FILE" "$FILE"
      ;;
  esac
done

# read back, so a silent write failure cannot pass
for CHANGE in "${CHANGES[@]}"; do
  IFS='|' read -r ACTION FILE KIND <<< "$CHANGE"
  case "$ACTION" in
    set) cmp -s "$FILE" "$WORK_DIR/$KIND.desired" || { echo "💥 MalfunctionError: $FILE lacks its shepherd block after the write" >&2; exit 1; } ;;
    strip) ! grep -q -- "<!-- $MARKER -->" "$FILE" || { echo "💥 MalfunctionError: $FILE still carries a shepherd block after the strip" >&2; exit 1; } ;;
    brain) grep -qxF -- "brain: $BRAIN" "$FILE" || { echo "💥 MalfunctionError: $FILE lacks its opus brain after the write" >&2; exit 1; } ;;
    judge) grep -q -- '--mechanism approved?' "$FILE" || { echo "💥 MalfunctionError: $FILE lacks the approved? judge after the write" >&2; exit 1; } ;;
    unreview) ! grep -qx -- "    # $MARKER" "$FILE" || { echo "💥 MalfunctionError: $FILE still carries shepherd self-reviews after the strip" >&2; exit 1; } ;;
  esac
done

echo "   └─ shepherded: this route sees the whole and decomposes it for other crews"
echo "      ├─ a sponsor approves the roadmap: rhx route.stone.set --stone 4.1.roadmap --as approved"
echo "      ├─ the coordinator sprouts each roadmap task as its own behavior"
echo "      └─ see define.decomposition-via (role=decomposer)"
