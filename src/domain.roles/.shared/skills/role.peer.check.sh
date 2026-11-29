#!/usr/bin/env bash
######################################################################
# .what = check, at boot, that a role's peer roles are linked in this
#         repo; name the exact fix for each one that is not
#
# .why  = a role that composes with another (the pioneer with
#         bhrain/navigator, the collaborator with a goal store) boots
#         blind to that half when the peer is absent, and naught else
#         would tell the seat so. one check serves every such role, so a
#         fix to its read or its notice lands for all of them at once
#
# .note = a peer `<repo>/<role>` is read as the role registry convention has it:
#         repo `<repo>` ships as the npm package `rhachet-roles-<repo>`. this
#         check ships in rhachet-roles-bhuild, so a bhuild peer is installed
#         already and gets no install line. a peer outside that convention gets
#         a wrong install line; the link and enroll lines still hold
#
# usage:
#   role.peer.check.sh --for pioneer --peer bhrain/navigator
#   role.peer.check.sh --for collaborator --peer bhrain/achiever
#
#   each role ships a thin `<role>.peer.check.sh` that passes `--for` and
#   its declared peers as `--peer-default`s; the role's onBoot hook passes
#   its `--peer`s. the declaration (get<Role>Role.ts) is the source, and a
#   clamp ties both copies to it. with no `--peer`, the defaults are read,
#   so a bare `rhx <role>.peer.check` by hand checks the role's own peers
#
# guarantee:
#   - reads only; never installs, links, or enrolls a role
#   - prints naught when every peer is linked (rhachet's run banner is
#     rhachet's own, and still prints)
#   - else prints one notice: the absent peers, then the install (per
#     package the repo's package.json does not declare, in the repo's own
#     package manager), the link,
#     the enroll (a fresh session), and the re-check by hand
#   - reads the link at the nearest ancestor that holds `.agent/`, so a
#     boot from a subdir or a monorepo package never misreads it
#   - exit 0 on every boot: a boot hook informs, it never halts the session
#   - exit 2 on an argument it does not take, or on no --for, or on no
#     --peer and no --peer-default
######################################################################
set -euo pipefail

FOR=""
PEERS=()
PEERS_DEFAULT=()

# refuse a peer that is not <repo>/<role>, in one qualified line
# .note = named args: need_peer_shape flag=<flag> value=<value>
need_peer_shape() {
  local flag="" value="" pair
  for pair in "$@"; do
    case "$pair" in
      flag=*) flag="${pair#flag=}" ;;
      value=*) value="${pair#value=}" ;;
    esac
  done
  if [[ ! "$value" =~ ^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$ ]]; then
    echo "✋ ConstraintError: $flag takes <repo>/<role>, got '$value'" >&2
    echo "   └─ e.g. $flag ${PEERS_DEFAULT[0]:-bhrain/navigator}" >&2
    exit 2
  fi
}

# refuse a flag with no value, in one qualified line
# .note = named args: need_value flag=<flag> left=<count of args left>
need_value() {
  local flag="" left=0 pair
  for pair in "$@"; do
    case "$pair" in
      flag=*) flag="${pair#flag=}" ;;
      left=*) left="${pair#left=}" ;;
    esac
  done
  if [[ "$left" -lt 2 ]]; then
    echo "✋ ConstraintError: $flag needs a value" >&2
    echo "   └─ run \`rhx ${FOR:-<role>}.peer.check --help\` for its usage" >&2
    exit 2
  fi
}

while [[ $# -gt 0 ]]; do
  case $1 in
    # the args rhachet passes to every skill: ignored
    --skill|--repo|--role)
      need_value flag="$1" left="$#"
      shift 2
      ;;
    # the end-of-options mark a dispatcher may put before a skill's own args:
    # it carries no value, so it is dropped
    --)
      shift
      ;;
    --for)
      need_value flag="$1" left="$#"
      FOR="$2"
      shift 2
      ;;
    --peer)
      need_value flag="$1" left="$#"
      need_peer_shape flag="$1" value="$2"
      PEERS+=("$2")
      shift 2
      ;;
    --peer-default)
      need_value flag="$1" left="$#"
      need_peer_shape flag="$1" value="$2"
      PEERS_DEFAULT+=("$2")
      shift 2
      ;;
    --help|-h)
      EXAMPLE="${PEERS_DEFAULT[0]:-bhrain/navigator}"
      echo "${FOR:-<role>}.peer.check — check that the role's peer roles are linked here"
      echo "  usage:   rhx ${FOR:-<role>}.peer.check [--peer <repo>/<role> …]"
      echo "  inputs:  --peer (repeatable) a peer role, e.g. ${EXAMPLE}."
      echo "           default: the role's own declared peers${PEERS_DEFAULT[0]:+ (${PEERS_DEFAULT[*]})}."
      echo "           runs onBoot, where the role's hook passes its peers. prints naught"
      echo "           when .agent/repo=<repo>/role=<role> exists for each, else prints the"
      echo "           install, link, and enroll that fix it. exit 0 either way"
      echo "  example: rhx ${FOR:-<role>}.peer.check"
      exit 0
      ;;
    # refuse an unknown token: a token here is a caller's mistake, never a
    # value to drop in silence
    *)
      echo "✋ ConstraintError: ${FOR:-<role>}.peer.check does not take '$1'" >&2
      echo "   └─ run \`rhx ${FOR:-<role>}.peer.check --help\` for its usage" >&2
      exit 2
      ;;
  esac
done

# the role and at least one peer are required: the hook passes both, and a
# bare hand run falls back to the role's declared peers
if [[ -z "$FOR" ]]; then
  echo "✋ ConstraintError: no --for given; call this through a role's <role>.peer.check" >&2
  echo "   └─ fix: rhx <role>.peer.check (e.g. rhx pioneer.peer.check); --help names its usage" >&2
  exit 2
fi
if [[ ${#PEERS[@]} -eq 0 && ${#PEERS_DEFAULT[@]} -gt 0 ]]; then
  PEERS=("${PEERS_DEFAULT[@]}")
fi
if [[ ${#PEERS[@]} -eq 0 ]]; then
  echo "✋ ConstraintError: ${FOR}.peer.check needs at least one --peer <repo>/<role>" >&2
  echo "   └─ run \`rhx ${FOR}.peer.check --help\` for its usage" >&2
  exit 2
fi

# the root: the nearest ancestor that holds .agent/, else the git root, else here
asRoot() {
  local dir="$PWD"
  while [[ "$dir" != "/" ]]; do
    if [[ -d "$dir/.agent" ]]; then echo "$dir"; return 0; fi
    dir="$(dirname "$dir")"
  done
  # no git repo here is a known case, so it falls to pwd; any other git fault is named
  local top
  if top="$(git rev-parse --show-toplevel 2>&1)"; then echo "$top"; return 0; fi
  if [[ "$top" != *"not a git repository"* ]]; then
    echo "💥 MalfunctionError: git rev-parse failed ($top); the link is read at $PWD" >&2
    echo "   └─ fix: read git's error above, or run the check from the repo root" >&2
  fi
  pwd
}
ROOT="$(asRoot)"

# a role package counts as installed only when the repo's package.json declares
# it: `rhx init --roles` finds a role only in a declared rhachet-roles-* dep, so
# a hoisted, undeclared copy in node_modules is no install. node is present, as
# rhachet runs on it. rc 0 = declared · 1 = absent (no package.json reads as absent)
# · 2 = a package.json node cannot read: the fault is named on stderr, since an
# install line would not repair it
# .note = named args: isDeclared name=<package name>
isDeclared() {
  local name="" pair
  for pair in "$@"; do
    case "$pair" in
      name=*) name="${pair#name=}" ;;
    esac
  done
  [[ -f "$ROOT/package.json" ]] || return 1
  node -e '
    const [path, name] = process.argv.slice(1);
    let pkg;
    try { pkg = JSON.parse(require("fs").readFileSync(path, "utf8")); }
    catch (error) {
      console.error(`💥 MalfunctionError: ${path} cannot be read as json (${error.message})`);
      console.error("   └─ fix: repair that package.json, then re-check; until then its role packages cannot be told");
      process.exit(2);
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies };
    process.exit(deps[name] === undefined ? 1 : 0);
  ' "$ROOT/package.json" "$name"
}

# the peers absent from the link, and the role packages absent from the install
ABSENT=()
PACKAGES=()
for PEER in "${PEERS[@]}"; do
  REPO="${PEER%%/*}"
  ROLE="${PEER##*/}"
  if [[ -d "$ROOT/.agent/repo=$REPO/role=$ROLE" ]]; then continue; fi
  ABSENT+=("$PEER")
  # bhuild is the package this check ships in, so it is installed already (see the .note above)
  [[ "$REPO" == "bhuild" ]] && continue
  [[ " ${PACKAGES[*]:-} " =~ " rhachet-roles-$REPO " ]] && continue
  DECLARED=0
  isDeclared name="rhachet-roles-$REPO" || DECLARED=$?
  # only a known absence earns an install line; an unreadable package.json was named above
  if [[ "$DECLARED" -eq 1 ]]; then PACKAGES+=("rhachet-roles-$REPO"); fi
done

# silent when every peer is linked: the check adds naught to the boot
# (rhachet's own run banner still prints; that is rhachet's, not this check's)
if [[ ${#ABSENT[@]} -eq 0 ]]; then
  exit 0
fi

# the install verb of the repo's own package manager. a pnpm workspace root refuses a bare add, so it gets -w
asInstall() {
  if [[ -f "$ROOT/pnpm-lock.yaml" && -f "$ROOT/pnpm-workspace.yaml" ]]; then echo "pnpm add -D -w"; return 0; fi
  if [[ -f "$ROOT/pnpm-lock.yaml" ]]; then echo "pnpm add -D"; return 0; fi
  if [[ -f "$ROOT/yarn.lock" ]]; then echo "yarn add -D"; return 0; fi
  echo "npm install -D"
}

# the lines of the fix: install (only what is absent), link, enroll
NAMES_ABSENT="$(printf '%s\n' "${ABSENT[@]}" | sed 's#.*/##' | paste -sd, -)"
NAMES_ALL="$(printf '%s\n' "${PEERS[@]}" | sed 's#.*/##' | paste -sd, -)"
LINES=()
if [[ ${#PACKAGES[@]} -gt 0 ]]; then
  LINES+=("$(asInstall) ${PACKAGES[*]}")
fi
LINES+=("rhx init --roles +${NAMES_ABSENT//,/,+}")
# each line is a whole command, so a paste runs it; the enroll's caveat rides as
# a child branch below it, never on the command line
LINES+=("rhx enroll claude --roles +${FOR},+${NAMES_ALL//,/,+}")

# the re-check a human can run by hand, with the same peers the hook passes
RECHECK="rhx ${FOR}.peer.check$(printf ' --peer %s' "${PEERS[@]}")"

# the notice: what is absent, why it matters, and the fix. each peer reads as
# <repo>/<role>, the one form the hook, the re-check, and --help use too, and
# the headline names each absent peer once: `a/x`, `a/x and b/y`, `a/x, b/y and c/z`
SUBJECT="${ABSENT[0]}"
if [[ ${#ABSENT[@]} -gt 1 ]]; then
  SUBJECT="$(printf '%s\n' "${ABSENT[@]:0:${#ABSENT[@]}-1}" | paste -sd, - | sed 's/,/, /g') and ${ABSENT[${#ABSENT[@]}-1]}"
fi
# the link names the absent peers; the enroll carries every peer, so its group
# is counted from all of them, never from the absent alone
VERB="is"; PRONOUN="it"; NOUN="the peer"
if [[ ${#ABSENT[@]} -gt 1 ]]; then
  VERB="are"; PRONOUN="them"; NOUN="the peers"
fi
GROUP="the pair"
if [[ ${#PEERS[@]} -gt 1 ]]; then GROUP="the set"; fi
echo "🟡 ${FOR} composes ${SUBJECT}, which ${VERB} not linked here"
echo "   ├─ the ${FOR}'s briefs lean on ${PRONOUN}; a seat booted without ${PRONOUN} reads them blind"
echo "   ├─ fix: link ${NOUN}, then enroll ${GROUP}"
LAST=$(( ${#LINES[@]} - 1 ))
for INDEX in "${!LINES[@]}"; do
  if [[ "$INDEX" -eq "$LAST" ]]; then
    echo "   │  └─ ${LINES[$INDEX]}"
    echo "   │     └─ this starts a fresh session"
  else
    echo "   │  ├─ ${LINES[$INDEX]}"
  fi
done
echo "   └─ re-check: ${RECHECK}"
exit 0
