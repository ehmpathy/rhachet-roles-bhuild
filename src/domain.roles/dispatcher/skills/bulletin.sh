#!/usr/bin/env bash
######################################################################
# .what = a durable notice board: post a bulletin once, and every
#         clone that subscribes to its tag is shown it once at its
#         next prompt (and again whenever it is reposted). a clone
#         parked at its prompt is woken to read it
#
# .why  = an order sent to a clone is not durable: a text lands in one
#         session, is read once, and is gone with that session's
#         context. a temporary fact (an outage, a stopgap, a pointer to
#         a new brief) must outlive the message that carried it, and
#         reach the clones that were not in the room.
#
#         a bulletin is that fact, on disk, with an author (who is
#         accountable), an expiry (so it cannot rot into a lie), and a
#         tag (so the clones who need it get it, and the rest do not).
#         a law is no bulletin: it belongs in a role brief
#         (rule.forbid.broadcast-what-a-brief-owns).
#
# usage:
#   rhx bulletin set --slug <s> --for <tag> --author <who> --say @stdin \
#                    [--ttl <N>m|<N>h|<N>d | --expires-at <YYYY-MM-DD | YYYY-MM-DDTHH:MM:SSZ>] \
#                    [--expires-if '<the events that retire it sooner>'] \
#                    [--brief <repo-relative path>]...
#                                      --brief (repeatable) names a brief a live
#                                      seat must re-read in full: the onTalk form
#                                      inlines its whole body, since a seat whose
#                                      session predates a role link has only
#                                      what its boot loaded. the reload path.
#                                      post (or replace) one bulletin. the
#                                      body comes from stdin with --say @stdin,
#                                      or inline with --say '<text>'. a repeat
#                                      with the same slug replaces it (upsert),
#                                      and counts as a new post to every seat.
#                                      after the write, each seat the tag
#                                      reaches gets one wake in its phone
#                                      inbox; the phone daemon says it once the
#                                      seat is idle, so a parked seat reads it.
#                                      --ttl 3h sets expires-at = now + 3 hours
#                                      (UTC timestamp). --ttl and --expires-at
#                                      are mutually exclusive (exit 2).
#   rhx bulletin set ... --answers-asks '<pattern>'
#                                      the bulletin answers a class of asks: an ERE (case-blind) over
#                                      an ask's text. while the bulletin is active, an ask filer that
#                                      reads answers-asks refuses any ask whose text matches it, and
#                                      names this bulletin with its body. a repeat set replaces the whole
#                                      bulletin, so a repost restates the pattern
#   rhx bulletin set ... --evidence-read <path> [--proof <path | command>]
#                                      a bulletin reaches every seat of its tag, so two kinds of post owe a record:
#                                      --evidence-read <path>  required on a post that relays another seat's ask or
#                                          claim: the path you read that settles
#                                          it (a route artifact, a radio task, a pr, a transcript). the trigger is the
#                                          body: a relay phrase (per / from / asked by / reported by / told by) before a
#                                          seat (director, foreman, driver, mechanic, crew, clone, seat), or a seat
#                                          followed by asks / says / reports / claims / requests / wants / needs
#                                      --proof <path | command>  required on a post that claims a cure works:
#                                          the clamp log or the command that showed it. the trigger is the body: cure / fix / patch / repair near works /
#                                          verified / proven / confirmed / passes / holds / green (either order), or
#                                          "now works", "is cured", "cured at source". a path (one token) must exist
#                                          in this tree; a command (has a space) is taken as given
#                                      a "new brief unlocked: <path>" pointer owes neither (the path is the record).
#                                      both are kept in the file, as evidence-read: and proof: lines
#   rhx bulletin check [--for <tag>]   every active bulletin the two triggers above would refuse to post today
#                                      (a relay with no evidence-read: line, a cure claim with no proof: line), by the
#                                      same patterns `set` uses. exits 0; a repost with the flags clears each
#   rhx bulletin get [--for <tag>]     every active bulletin, newest first.
#                                      a plain get never reads or writes the
#                                      seen mark.
#   rhx bulletin get --only answers-asks
#                                      only the bulletins that declare answers-asks
#   rhx bulletin get --output json     a json array, one object per bulletin:
#                                      {slug, for, author, saidAt, expiresAt, answersAsks, body}.
#                                      composes with --for, --only, --include. not with --when
#   rhx bulletin get --include expired also the bulletins past expires-at
#   rhx bulletin get --for <tag> --when hook.onTalk
#                                      the subscriber form (alias: hook.onStop; it
#                                      rides each prompt, never Stop, since Stop
#                                      stdout at exit 0 never reaches the brain):
#                                      every active bulletin for the tag that this
#                                      seat has not yet been shown, compact, then
#                                      records them as seen. prints naught when
#                                      there is naught new. never exits 2.
#   rhx bulletin get --for <tag> --when hook.onBoot
#                                      the session-start form (SessionStart hook:
#                                      startup, resume, clear, compact): every
#                                      active bulletin for the tag (+ @all), seen
#                                      or not, compact; a --brief shows as a path
#                                      (a session that starts now boots its roles).
#                                      records them as seen. never exits 2.
#   rhx bulletin del --slug <s>        retire one. an absent slug is a no-op.
#
# .tag  = `role=<slug>` or `@all`. a tag is matched exactly: a bulletin
#         for `role=director` is shown to `--for role=director` and to no
#         other tag. one exception: `--for @all` is global — every
#         subscriber, whatever its tag, is shown it. a hook reads one fixed
#         tag; a role that wants its own wires its own hook.
#
# .seen = the highwater mark. a seat is a clone: its mark is
#         <toplevel>/.agent/.bulletin/seen.<RHACHET_CLONE_SERIAL>, so each
#         clone of a crew sees each post once, through any hook of any tag.
#         with no serial (a bare shell) the mark is seen.<tag>, per tree.
#         one line per bulletin it has been shown, keyed `slug|said-at`
#         (slug alone would hide a repost; said-at alone would collide when
#         two posts share a second). a seat with no mark is shown every
#         active bulletin once. the dir carries its own `*` .gitignore.
#         toplevel = the git toplevel of the cwd, else the cwd.
#
# .expiry = two independent clocks:
#           expires-at  a date or a timestamp. past it, the bulletin is hidden
#                       by default. a bare date is live through that day (UTC).
#                       null = no clock.
#           expires-if  prose: the events that must happen to retire it sooner.
#                       the board cannot test a prose condition, so it shows it
#                       to a subscriber, and a subscriber who sees the condition
#                       has been met retires it with `bulletin del`.
#
# .board  = one plaintext file per bulletin: <dir>/<slug>.md
#           dir = $BULLETIN_DIR, else <main checkout>/.agent/.bulletins.
#           from a worktree the dir is under the main checkout (the parent
#           of the shared git-common-dir), so a post reaches every worktree of
#           the repo at once, with no merge between. untracked: the dir
#           carries its own `*` .gitignore, since each post's said-at is a
#           time of day, which no tracked file may carry.
#           $BULLETIN_NOW overrides the clock (tests).
#           $BULLETIN_WAKE=off skips the wake (tests, or a quiet post).
#
# .file   = key: value lines, then '---', then the body:
#             slug: <slug>
#             for: <tag>
#             author: <who>
#             said-at: <timestamp>
#             expires-at: <date | timestamp | null>
#             expires-if: <prose | null>
#             answers-asks: <ERE>          (optional)
#             evidence-read: <path>        (optional; required on a post that relays another seat)
#             proof: <path | command>      (optional; required on a post that claims a cure works)
#             brief: <repo-relative path>  (optional, repeatable)
#             ---
#             <body>
#
# guarantee:
#   - set is an upsert; a repeat with the same slug and fields rewrites one file
#   - --ttl computes expires-at from the clock; it never coexists with --expires-at
#   - del is idempotent
#   - a plain get never writes
#   - hook.onTalk shows a bulletin once per seat per post, never exits 2, and
#     prints naught when none is new
#   - set wakes each idle seat the tag reaches; a wake fault never fails the post
#   - hook.onBoot (SessionStart: startup, resume, clear, compact) shows every
#     active bulletin for the tag (+ @all), seen or not, never exits 2. a new or
#     compacted session has no context while the seen mark survives it, so a
#     post with no expiry must be re-shown at every session start
#   - exit 0 = ok, 1 = malfunction, 2 = constraint
######################################################################

set -uo pipefail

VERB=""
SLUG=""
TAG=""
AUTHOR=""
SAY=""
SAY_SET="false"
EXPIRES_AT="null"
EXPIRES_AT_SET="false"
TTL=""
EXPIRES_IF="null"
INCLUDE=""
WHEN=""
ANSWERS_ASKS=""
EVIDENCE_READ=""
PROOF=""
ONLY=""
OUTPUT="tree"
BRIEFS=()

# in the hook form every failure is a stderr line and an exit 0: a hook that
# exits 2 blocks the turn it rides on.
__fail() {
  local code="$1"; shift
  local glyph="✋ ConstraintError:"
  [[ "$code" == "1" ]] && glyph="💥 MalfunctionError:"
  echo "$glyph $*" >&2
  # only a read rides a hook: a set, del, or check that names --when still fails loud, so a
  # refused post never reads as a landed one
  if [[ "$WHEN" == "hook.onTalk" || "$WHEN" == "hook.onBoot" ]] && [[ "$VERB_WRITES" != "true" ]]; then exit 0; fi
  exit "$code"
}

__show_help() {
  # the header's `####` border lines frame the source, not the help: drop them
  sed -n '2,/^####/p' "$0" | sed 's/^# \{0,1\}//' | sed '/^##*$/d'
}

# pre-scan: the hook form must be known before any arg can fail. only the value of --when
# counts, so a body or a slug that reads `hook.onTalk` never turns a set into a silent hook
prev=""
VERB_WRITES="false"
for arg in "$@"; do
  if [[ "$prev" == "--when" ]]; then
    [[ "$arg" == "hook.onTalk" || "$arg" == "hook.onStop" ]] && WHEN="hook.onTalk"
    [[ "$arg" == "hook.onBoot" ]] && WHEN="hook.onBoot"
  fi
  # a verb is a bare word that is no flag's value; a body or slug that reads `set` is a value
  case "$prev" in
    --skill|--repo|--role|--slug|--for|--author|--say|--expires-at|--ttl|--expires-if|--include|--brief|--answers-asks|--evidence-read|--proof|--only|--output|--when) ;;
    *) [[ "$arg" == "set" || "$arg" == "del" || "$arg" == "check" ]] && VERB_WRITES="true" ;;
  esac
  prev="$arg"
done

if [[ $# -gt 0 ]]; then
  case "$1" in
    set|get|del|check) VERB="$1"; shift ;;
    --help|-h|help) __show_help; exit 0 ;;
    --skill|--repo|--role|--) ;;
    *) __fail 2 "unknown verb '$1' — this skill takes set, get, del, or check. run 'rhx bulletin --help' for the whole contract." ;;
  esac
fi

while [[ $# -gt 0 ]]; do
  # a flag that takes a value must have one: a bare flag at the end would `shift 2` past it
  case "$1" in
    --skill|--repo|--role|--slug|--for|--author|--say|--expires-at|--ttl|--expires-if|--include|--brief|--answers-asks|--evidence-read|--proof|--only|--output|--when)
      [[ $# -ge 2 ]] || __fail 2 "$1 needs a value. run 'rhx bulletin --help' for the whole contract." ;;
  esac
  case "$1" in
    --skill|--repo|--role) shift 2 ;;
    # `rhachet run --skill bulletin -- <args>` passes its separator through; it carries no arg
    --) shift ;;
    --help|-h) __show_help; exit 0 ;;
    # rhx puts --skill/--repo/--role first, so the verb arrives after them, not as $1
    set|get|del|check)
      [[ -n "$VERB" ]] && __fail 2 "two verbs: '$VERB' and '$1'. pass one of set, get, del, check"
      VERB="$1"; shift ;;
    --slug) SLUG="${2:-}"; shift 2 ;;
    --for) TAG="${2:-}"; shift 2 ;;
    --author) AUTHOR="${2:-}"; shift 2 ;;
    --say) SAY="${2:-}"; SAY_SET="true"; shift 2 ;;
    --expires-at) EXPIRES_AT="${2:-}"; EXPIRES_AT_SET="true"; shift 2 ;;
    --ttl) TTL="${2:-}"; shift 2 ;;
    --expires-if) EXPIRES_IF="${2:-}"; shift 2 ;;
    --include) INCLUDE="${2:-}"; shift 2 ;;
    --brief) BRIEFS+=("${2:-}"); shift 2 ;;
    --answers-asks) ANSWERS_ASKS="${2:-}"; shift 2 ;;
    --evidence-read) EVIDENCE_READ="${2:-}"; shift 2 ;;
    --proof) PROOF="${2:-}"; shift 2 ;;
    --only) ONLY="${2:-}"; shift 2 ;;
    --output) OUTPUT="${2:-}"; shift 2 ;;
    # hook.onStop is the source's name for the form that rides each prompt; it reads as hook.onTalk
    --when) WHEN="${2:-}"; [[ "$WHEN" == "hook.onStop" ]] && WHEN="hook.onTalk"; shift 2 ;;
    # a bare word before any verb is a mistyped verb, so it names the verbs, not the flags
    [!-]*) [[ -z "$VERB" ]] && __fail 2 "unknown verb '$1' — this skill takes set, get, del, or check. run 'rhx bulletin --help' for the whole contract."
      __fail 2 "unknown arg: $1 — this skill takes --slug, --for, --author, --say, --brief, --answers-asks, --evidence-read, --proof, --ttl, --expires-at, --expires-if, --include expired, --only answers-asks, --output json, --when hook.onTalk|hook.onBoot. run 'rhx bulletin --help' for the whole contract." ;;
    # an unknown arg fails: a silently dropped --for would answer a question the
    # caller never asked (a fleet-wide board read as one tag's).
    *) __fail 2 "unknown arg: $1 — this skill takes --slug, --for, --author, --say, --brief, --answers-asks, --evidence-read, --proof, --ttl, --expires-at, --expires-if, --include expired, --only answers-asks, --output json, --when hook.onTalk|hook.onBoot. run 'rhx bulletin --help' for the whole contract." ;;
  esac
done

[[ -z "$VERB" ]] && { __show_help; exit 2; }
if [[ -n "$WHEN" && "$WHEN" != "hook.onTalk" && "$WHEN" != "hook.onBoot" ]]; then
  __fail 2 "--when takes hook.onTalk or hook.onBoot (got '$WHEN')"
fi

# ---------------------------------------------------------------- ops

__bulletin_dir() {
  if [[ -n "${BULLETIN_DIR:-}" ]]; then echo "$BULLETIN_DIR"; return 0; fi
  local common top
  common="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || return 1
  if [[ "$(basename "$common")" == ".git" ]]; then
    echo "$(dirname "$common")/.agent/.bulletins"
    return 0
  fi
  top="$(git rev-parse --show-toplevel 2>/dev/null)" || return 1
  echo "$top/.agent/.bulletins"
}

# the board dir ignores itself: each post carries a time of day, which no tracked file may
__bulletin_dir_gen() {
  local dir="$1"
  mkdir -p "$dir" || return 1
  [[ -f "$dir/.gitignore" ]] || printf '*\n' > "$dir/.gitignore"
}

__now() { echo "${BULLETIN_NOW:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}"; }

# now + ttl, as a UTC timestamp. gnu date first, bsd date as the fallback.
__expires_from_ttl() {
  local ttl="$1" n unit secs epoch now
  n="${ttl%?}"
  unit="${ttl: -1}"
  case "$unit" in
    m) secs=$((10#$n * 60)) ;;
    h) secs=$((10#$n * 3600)) ;;
    d) secs=$((10#$n * 86400)) ;;
    *) return 1 ;;
  esac
  now="$(__now)"
  epoch="$(date -u -d "$now" +%s 2>/dev/null)" \
    || epoch="$(date -u -j -f '%Y-%m-%dT%H:%M:%SZ' "$now" +%s 2>/dev/null)" \
    || return 1
  date -u -d "@$((epoch + secs))" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null \
    || date -u -r "$((epoch + secs))" +%Y-%m-%dT%H:%M:%SZ
}

# header field of one bulletin file; prints the value, or naught
__field() {
  awk -v k="$2" '/^---$/{exit} index($0, k": ")==1 {print substr($0, length(k)+3); exit}' "$1"
}

__body() {
  awk 'f{print} /^---$/ && !f{f=1}' "$1"
}

# a stored field as a human reads it: the file keeps `null` for an absent expiry, a human sees `none`
__as_human_value() {
  if [[ "$1" == "null" ]]; then echo "none"; return 0; fi
  echo "$1"
}

# a bare date is live through that day
__expires_key() {
  local v="$1"
  [[ "$v" == "null" || -z "$v" ]] && { echo ""; return; }
  if [[ "$v" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then echo "${v}T23:59:59Z"; else echo "$v"; fi
}

__is_expired() {
  local key; key="$(__expires_key "$(__field "$1" expires-at)")"
  [[ -z "$key" ]] && return 1
  [[ "$key" < "$(__now)" ]]
}

__list_files_newest_first() {
  __index_files_newest_first "$1" | cut -f5
}

# one awk pass over every bulletin header, newest first:
#   said-at \t slug \t for \t expires-at \t path
# .why = a get once spawned ~5 forks per file (awk per field, date per expiry check). at 32 posts
#        under load 72 that was 14s of script plus 6s of rhx startup, past the 10s hook timeout a
#        live seat had captured at spawn. the harness dropped the output, so no director saw a post.
#        the hook path must stay a few forks, total
__index_files_newest_first() {
  local dir="$1" f files=()
  [[ -d "$dir" ]] || return 0
  for f in "$dir"/*.md; do [[ -f "$f" ]] && files+=("$f"); done
  [[ ${#files[@]} -eq 0 ]] && return 0
  awk -v OFS='\t' '
    function emit() { if (path != "") print said, slug, tag, xat, path }
    FNR == 1 { emit(); path = FILENAME; said = ""; slug = ""; tag = ""; xat = ""; hdr = 1 }
    hdr && /^---$/ { hdr = 0; next }
    hdr && index($0, "said-at: ") == 1    { said = substr($0, 10) }
    hdr && index($0, "slug: ") == 1       { slug = substr($0, 7) }
    hdr && index($0, "for: ") == 1        { tag = substr($0, 6) }
    hdr && index($0, "expires-at: ") == 1 { xat = substr($0, 13) }
    END { emit() }
  ' "${files[@]}" | sort -t $'\t' -k1,1 -r
}

__is_valid_slug() { [[ "$1" =~ ^[a-z0-9][a-z0-9._-]*$ ]]; }
__is_valid_tag() { [[ "$1" =~ ^[A-Za-z0-9@][A-Za-z0-9@=._/-]*$ ]]; }
__is_valid_ttl() { [[ "$1" =~ ^[0-9]{1,6}[mhd]$ && ! "$1" =~ ^0+[mhd]$ ]]; }
__is_valid_expires() {
  [[ "$1" == "null" ]] && return 0
  [[ "$1" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] && return 0
  [[ "$1" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]]
}
__has_newline() { [[ "$1" == *$'\n'* ]]; }

# ------------------------------------------------------------ seen mark

# the seat's record: the clone, by its serial, so one clone sees one post once through any
# hook of any tag. a bare shell has no serial, so its mark is this tree + a tag, as before.
# a tag's `/` is the one path char it may have.
__seen_file() {
  local top key
  top="$(git rev-parse --show-toplevel 2>/dev/null)" || top="$PWD"
  if [[ "${RHACHET_CLONE_SERIAL:-}" =~ ^[A-Za-z0-9._-]+$ ]]; then
    echo "$top/.agent/.bulletin/seen.$RHACHET_CLONE_SERIAL"
    return 0
  fi
  key="${TAG:-__all}"
  key="${key//\//+}"
  echo "$top/.agent/.bulletin/seen.$key"
}

# slug AND said-at: a repost has a new said-at; two posts may share a second
__seen_key() { echo "$(__field "$1" slug)|$(__field "$1" said-at)"; }

# .what = refuse a durable law posted as a bulletin
# .why  = a bulletin carries temporary information; a law belongs in a role brief that boots
#         every session (rule.forbid.broadcast-what-a-brief-owns). a pointer bulletin with a ttl
#         ("new brief unlocked: <path>") is the one sanctioned way to announce a law
__refuse_a_law() {
  local body="$1" lower_body lower_if
  lower_body="$(printf '%s' "$body" | tr '[:upper:]' '[:lower:]')"
  lower_if="$(printf '%s' "$EXPIRES_IF" | tr '[:upper:]' '[:lower:]')"

  # a pointer is news, and news ends: with no ttl it would outlive its news
  if [[ "$lower_body" == "new brief unlocked:"* && -z "$TTL" ]]; then
    __fail 2 "a pointer with no ttl: 'new brief unlocked:' is news, and news ends. add --ttl 3h, so the pointer retires once each live seat has seen it (rule.forbid.broadcast-what-a-brief-owns)."
  fi

  # a pointer to an enrolled brief, with a ttl, is allowed
  if [[ "$lower_body" == "new brief unlocked:"* ]]; then return 0; fi

  # an expiry that names an order or rule change is no expiry: the content is a law
  if printf '%s' "$lower_if" | grep -Eq '(commander|human|director|foreman) (changes|names|lifts|reposts)|reposts this|this order|this rule|^never'; then
    __fail 2 "a law in a bulletin: --expires-if names an order or rule change ('$EXPIRES_IF'), not a world event. an expiry must name a world event the condition ends on (e.g. 'the forecast api is back up'). a rule that lasts until someone changes it is a brief: pave it in the role, then announce it with a pointer and --ttl."
  fi

  # a body that declares a law reads as never / always / a director must
  if printf '%s' "$lower_body" | grep -Eq '(^|[^a-z])(never|always)([^a-z]|$)|a director must|every director must'; then
    __fail 2 "a law in a bulletin: the body declares a law (never / always / a director must). bulletins = temporary information; roles = permanent information (rule.forbid.broadcast-what-a-brief-owns). pave it as a rule brief at say in the role's boot.yml, then announce it: rhx bulletin set --slug <slug> --for <tag> --author <you> --ttl 3h --say 'new brief unlocked: <path>'"
  fi
  return 0
}

# .what = the seats a post may relay, and the words that make a body relay one or claim a cure
# .note = lower-case ERE over a lower-cased body
SEAT_RE='(director|direction|foreman|driver|mechanic|crew|clone|seat|surdirector|subdirector)'
RELAY_RE="(per|relayed from|asked by|requested by|reported by|claimed by|told by|from)[[:space:]]+(the[[:space:]]+)?[a-z0-9._=-]*${SEAT_RE}|${SEAT_RE}[a-z0-9._ -]{0,40}[[:space:]](asks|asked|says|said|reports|reported|claims|claimed|requests|requested|wants|needs)([^a-z]|\$)"
CURE_RE='(cure[ds]?|fix(es|ed)?|patch(es|ed)?|repair(s|ed)?)[^.]{0,60}(works?|worked|verified|proven|confirmed|passes|passed|holds|green)|(works?|worked|verified|proven|confirmed|passes|passed|holds|green)[^.]{0,60}(cure|fix|patch|repair)|now works|works now|(is|are) cured|cured at (the )?source'

# .what = a post that relays another seat owes the path it read; a post that claims a cure works owes its proof
# .why  = a bulletin reaches every seat of its tag, so an unread relay or an unproven cure spreads to all of them at
#         once. the trigger is the body, the
#         smallest read that stays honest: a pointer post ("new brief unlocked: <path>") owes neither, its path is the record
__require_evidence_and_proof() {
  local body="$1" lower top
  lower="$(printf '%s' "$body" | tr '[:upper:]' '[:lower:]')"
  top="$(git rev-parse --show-toplevel 2>/dev/null)" || top="$PWD"

  # a given flag is checked whether or not the body needs it
  if [[ -n "$EVIDENCE_READ" ]]; then
    __has_newline "$EVIDENCE_READ" && __fail 2 "--evidence-read must be one line"
    [[ "$EVIDENCE_READ" =~ [/.][A-Za-z0-9_=-]+ ]] \
      || __fail 2 "--evidence-read must name at least one path read, got '$EVIDENCE_READ'. e.g. --evidence-read '.route/<route>/<file>.md'"
  fi
  if [[ -n "$PROOF" ]]; then
    __has_newline "$PROOF" && __fail 2 "--proof must be one line"
    if [[ ! "$PROOF" =~ [[:space:]] && ! -e "$PROOF" && ! -e "$top/$PROOF" ]]; then
      __fail 2 "--proof path is absent: '$PROOF'. a proof that cannot be read proves naught: name a file in this tree, or the command that showed the cure (e.g. --proof 'rhx git.repo.test --what integration --scope <x> --mode apply')"
    fi
  fi

  [[ "$lower" == "new brief unlocked:"* ]] && return 0

  if [[ -z "$EVIDENCE_READ" ]] && printf '%s' "$lower" | grep -Eq -- "$RELAY_RE"; then
    __fail 2 "this post relays another seat's ask or claim, so it owes --evidence-read <path>: the path you read that settles it (a route artifact, a radio task, a pr, a transcript). an unread relay reaches every seat of the tag (rule.forbid.broadcast-what-a-brief-owns)"
  fi
  if [[ -z "$PROOF" ]] && printf '%s' "$lower" | grep -Eq -- "$CURE_RE"; then
    __fail 2 "this post claims a cure works, so it owes --proof <path | command>: the clamp log or the command that showed it work. an unproven cure reaches every seat of the tag (rule.forbid.broadcast-what-a-brief-owns)"
  fi
}

__bulletin_set() {
  if [[ -n "$TTL" && "$EXPIRES_AT_SET" == "true" ]]; then
    __fail 2 "--ttl and --expires-at are mutually exclusive: give the lifetime one way"
  fi
  [[ -z "$SLUG" ]] && __fail 2 "--slug is required"
  __is_valid_slug "$SLUG" || __fail 2 "--slug '$SLUG' must be lowercase [a-z0-9._-], starting alphanumeric"
  [[ -z "$TAG" ]] && __fail 2 "--for is required (a tag; e.g. role=director)"
  __is_valid_tag "$TAG" || __fail 2 "--for '$TAG' has a character a tag may not (allowed: letters, digits, @ = . _ / -)"
  # a seat subscribes by `role=<slug>` or reads `@all`; any other tag reaches no seat, so the post would be a dead letter
  [[ "$TAG" == "@all" || "$TAG" =~ ^role=[a-z0-9._-]+$ ]] || __fail 2 "--for '$TAG' reaches no seat: seats subscribe as role=<slug> (e.g. --for role=$TAG) or read @all"
  [[ -z "$AUTHOR" ]] && __fail 2 "--author is required: a bulletin names who is accountable for it"
  __has_newline "$AUTHOR" && __fail 2 "--author must be one line"
  if [[ -n "$TTL" ]]; then
    __is_valid_ttl "$TTL" || __fail 2 "--ttl '$TTL' must be <N>m, <N>h, or <N>d with N a positive integer (e.g. 90m, 3h, 2d)"
    EXPIRES_AT="$(__expires_from_ttl "$TTL")" || __fail 1 "could not compute now + $TTL (no usable date command)"
  fi
  [[ -z "$EXPIRES_AT" ]] && EXPIRES_AT="null"
  __is_valid_expires "$EXPIRES_AT" || __fail 2 "--expires-at '$EXPIRES_AT' must be YYYY-MM-DD or YYYY-MM-DDTHH:MM:SSZ"
  [[ -z "$EXPIRES_IF" ]] && EXPIRES_IF="null"
  __has_newline "$EXPIRES_IF" && __fail 2 "--expires-if must be one line"
  # the answers-asks pattern is read by jq (oniguruma) by each ask filer that honors it, so it
  # is compiled by jq here: a pattern that cannot compile would silently answer no ask at all
  if [[ -n "$ANSWERS_ASKS" ]]; then
    __has_newline "$ANSWERS_ASKS" && __fail 2 "--answers-asks must be one line"
    [[ -z "${ANSWERS_ASKS//[[:space:]]/}" ]] && __fail 2 "--answers-asks is blank — give a pattern, or leave the flag off"
    jq -n --arg p "$ANSWERS_ASKS" '"" | test($p; "i")' >/dev/null 2>&1 \
      || __fail 2 "--answers-asks '$ANSWERS_ASKS' does not compile as a regular expression (ERE, case-blind)"
  fi

  [[ "$SAY_SET" != "true" ]] && __fail 2 "--say is required (--say @stdin, or --say '<text>')"
  local body="$SAY"
  if [[ "$SAY" == "@stdin" ]]; then body="$(cat)"; fi
  [[ -z "${body//[[:space:]]/}" ]] && __fail 2 "the body is empty — a bulletin with no words informs no one"
  __refuse_a_law "$body"
  __require_evidence_and_proof "$body"

  # each --brief is a repo-relative path a live seat must re-read in full: a seat that booted
  # before the brief existed knows only what its boot loaded, so the hook inlines the body.
  local b top_set
  top_set="$(git rev-parse --show-toplevel 2>/dev/null)" || top_set="$PWD"
  # an empty array under `set -u` is an unbound error before bash 4.4; the `+` form expands to naught
  for b in ${BRIEFS[@]+"${BRIEFS[@]}"}; do
    [[ "$b" == /* || "$b" == *..* ]] && __fail 2 "--brief '$b' must be a repo-relative path with no '..' (e.g. .agent/repo=.this/role=any/briefs/<x>.md)"
    [[ -f "$top_set/$b" ]] || __fail 2 "--brief '$b' is not a file in this tree — a seat cannot re-read what does not exist"
  done

  local dir; dir="$(__bulletin_dir)" || __fail 1 "could not derive the bulletin dir (not in a git repo, and no \$BULLETIN_DIR)"
  __bulletin_dir_gen "$dir" || __fail 1 "could not create $dir"

  # said-at is read once: the file and the wake name the same post
  local file="$dir/$SLUG.md" prior="new" tmp said_at
  said_at="$(__now)"
  [[ -f "$file" ]] && prior="replaced"
  tmp="$(mktemp "$dir/.$SLUG.XXXXXX")" || __fail 1 "could not write in $dir"
  {
    echo "slug: $SLUG"
    echo "for: $TAG"
    echo "author: $AUTHOR"
    echo "said-at: $said_at"
    echo "expires-at: $EXPIRES_AT"
    echo "expires-if: $EXPIRES_IF"
    [[ -n "$ANSWERS_ASKS" ]] && echo "answers-asks: $ANSWERS_ASKS"
    [[ -n "$EVIDENCE_READ" ]] && echo "evidence-read: $EVIDENCE_READ"
    [[ -n "$PROOF" ]] && echo "proof: $PROOF"
    for b in ${BRIEFS[@]+"${BRIEFS[@]}"}; do echo "brief: $b"; done
    echo "---"
    printf '%s\n' "$body"
  } > "$tmp" || { rm -f "$tmp"; __fail 1 "could not write $tmp"; }
  mv "$tmp" "$file" || { rm -f "$tmp"; __fail 1 "could not place $file"; }

  echo "🦫 posted"
  echo ""
  echo "📢 bulletin set --slug $SLUG --for $TAG"
  echo "   ├─ author: $AUTHOR"
  echo "   ├─ expires-at: $(__as_human_value "$EXPIRES_AT")${TTL:+ (now + $TTL)}"
  echo "   ├─ expires-if: $(__as_human_value "$EXPIRES_IF")"
  [[ -n "$ANSWERS_ASKS" ]] && echo "   ├─ answers-asks: $ANSWERS_ASKS (an ask filer that honors it refuses a match and names this bulletin)"
  [[ -n "$EVIDENCE_READ" ]] && echo "   ├─ evidence-read: $EVIDENCE_READ"
  [[ -n "$PROOF" ]] && echo "   ├─ proof: $PROOF"
  echo "   ├─ file: $file ($prior)"

  # the poster has read its own post: mark it seen for the poster's clone, so its own hook shows it
  # no second time, and the wake its seat gets settles moot, unsaid. a bare shell has no serial
  if [[ "${RHACHET_CLONE_SERIAL:-}" =~ ^[A-Za-z0-9._-]+$ ]]; then
    local seen_own; seen_own="$(__seen_file)"
    if ! { mkdir -p "$(dirname "$seen_own")" \
      && { [[ -f "$(dirname "$seen_own")/.gitignore" ]] || printf '*\n' > "$(dirname "$seen_own")/.gitignore"; } \
      && printf '%s\n' "$SLUG|$said_at" >> "$seen_own"; } 2>/dev/null; then
      echo "💥 MalfunctionError: posted, but could not mark it seen for its poster at $seen_own — the poster sees its own post at its next prompt" >&2
    fi
  fi

  # wake each idle seat the tag reaches: a seat parked at its prompt runs no hook. the post has
  # landed already, so a wake that cannot run is a stderr line, never a failed post
  if [[ "${BULLETIN_WAKE:-on}" != "off" ]]; then
    local woke
    if woke="$(node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.bulletinWake())" -- \
      --slug "$SLUG" --said-at "$said_at" --author "$AUTHOR" --for "$TAG")"; then
      [[ -n "$woke" ]] && echo "   ├─ $woke"
    else
      echo "💥 MalfunctionError: posted, but the wake did not run. each seat sees the post at its next prompt" >&2
    fi
  else
    # an off wake is said aloud, so a stray env value never silences every wake unseen
    echo "   ├─ woke: off (\$BULLETIN_WAKE=off; each seat sees the post at its next prompt)"
  fi

  echo "   └─ a subscriber sees it once, at its next prompt"
  echo "      └─ rhx bulletin get --for $TAG --when hook.onTalk"
}

__bulletin_del() {
  [[ -n "$TTL" ]] && __fail 2 "--ttl applies to set only"
  [[ -z "$SLUG" ]] && __fail 2 "--slug is required"
  __is_valid_slug "$SLUG" || __fail 2 "--slug '$SLUG' must be lowercase [a-z0-9._-], starting alphanumeric"
  local dir; dir="$(__bulletin_dir)" || __fail 1 "could not derive the bulletin dir"
  local file="$dir/$SLUG.md"
  echo "🦫 retire"
  echo ""
  echo "📢 bulletin del --slug $SLUG"
  if [[ ! -f "$file" ]]; then
    echo "   └─ naught to retire: no bulletin '$SLUG'"
    return 0
  fi
  rm -f "$file" || __fail 1 "could not remove $file"
  echo "   └─ retired"
}

# .what = list the active bulletins that `set` would refuse today for want of --evidence-read or --proof
# .why  = a trigger added after a post does not reach that post, so the board is audited by the same patterns
#         `set` uses, and each hit is reposted with its flag
__bulletin_check() {
  local dir said slug for_tag exp f key now hits=0 lower why
  dir="$(__bulletin_dir)" || __fail 1 "could not derive the bulletin dir"
  now="$(__now)"
  echo "🦫 on the board"
  echo ""
  echo "📢 bulletin check${TAG:+ --for $TAG}"
  while IFS=$'\t' read -r said slug for_tag exp f; do
    [[ -z "$f" ]] && continue
    if [[ -n "$TAG" ]]; then [[ "$for_tag" != "$TAG" && "$for_tag" != "@all" ]] && continue; fi
    key=""
    if [[ -n "$exp" && "$exp" != "null" ]]; then
      if [[ "$exp" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then key="${exp}T23:59:59Z"; else key="$exp"; fi
    fi
    [[ -n "$key" && "$key" < "$now" ]] && continue
    lower="$(__body "$f" | tr '[:upper:]' '[:lower:]')"
    [[ "$lower" == "new brief unlocked:"* ]] && continue
    why=""
    if [[ -z "$(__field "$f" evidence-read)" ]] && printf '%s' "$lower" | grep -Eq -- "$RELAY_RE"; then why="relays a seat: owes --evidence-read"; fi
    if [[ -z "$(__field "$f" proof)" ]] && printf '%s' "$lower" | grep -Eq -- "$CURE_RE"; then why="${why:+$why; }claims a cure works: owes --proof"; fi
    [[ -z "$why" ]] && continue
    hits=$((hits + 1))
    echo "   ├─ $slug (for $for_tag, by $(__field "$f" author)): $why"
  done < <(__index_files_newest_first "$dir")
  if [[ "$hits" -eq 0 ]]; then
    echo "   └─ 0 of the active bulletins would be refused today; naught is owed"
    return 0
  fi
  echo "   └─ $hits of the active bulletins would be refused today; repost each with its flag (rhx bulletin set --slug <slug> … --evidence-read <path> | --proof <path | command>)"
}

__bulletin_get() {
  local dir files=() f
  [[ -n "$TTL" ]] && __fail 2 "--ttl applies to set only"
  dir="$(__bulletin_dir)" || __fail 1 "could not derive the bulletin dir"
  if [[ -n "$INCLUDE" && "$INCLUDE" != "expired" ]]; then
    __fail 2 "--include takes 'expired' (got '$INCLUDE')"
  fi
  [[ -n "$ANSWERS_ASKS" ]] && __fail 2 "--answers-asks applies to set only (to read the bulletins that declare one: get --only answers-asks)"
  [[ -n "$EVIDENCE_READ$PROOF" ]] && __fail 2 "--evidence-read and --proof apply to set only"
  [[ -n "$ONLY" && "$ONLY" != "answers-asks" ]] && __fail 2 "--only takes 'answers-asks' (got '$ONLY')"
  [[ "$OUTPUT" != "tree" && "$OUTPUT" != "json" ]] && __fail 2 "--output takes 'tree' or 'json' (got '$OUTPUT')"
  [[ "$OUTPUT" == "json" && -n "$WHEN" ]] && __fail 2 "--output json does not compose with --when: the subscriber forms are for a seat, the json is for a verb"

  # one index pass, then pure-bash filters: no fork per file (see __index_files_newest_first)
  # each file's seen key sits at the same index in `seen_keys`: a parallel array, since an
  # associative one needs bash 4 and macos ships bash 3.2
  local now said slug for_tag exp key seen_keys=()
  now="$(__now)"
  while IFS=$'\t' read -r said slug for_tag exp f; do
    [[ -z "$f" ]] && continue
    # `@all` is the global tag: a bulletin for it reaches every subscriber, whatever its tag
    if [[ -n "$TAG" ]]; then
      [[ "$for_tag" != "$TAG" && "$for_tag" != "@all" ]] && continue
    fi
    # a bare date is live through that day (the rule __expires_key states)
    key=""
    if [[ -n "$exp" && "$exp" != "null" ]]; then
      if [[ "$exp" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then key="${exp}T23:59:59Z"; else key="$exp"; fi
    fi
    if [[ -n "$key" && "$key" < "$now" && "$INCLUDE" != "expired" ]]; then continue; fi
    files+=("$f")
    seen_keys+=("$slug|$said")
  done < <(__index_files_newest_first "$dir")

  # --only answers-asks: keep the bulletins that declare the field. one grep over the active files, not
  # a fork per file; the header read in the loops below is what decides, so a body line that happens to
  # start with the key never counts
  if [[ "$ONLY" == "answers-asks" && ${#files[@]} -gt 0 ]]; then
    local kept=() fk
    while IFS= read -r fk; do
      [[ -n "$(__field "$fk" answers-asks)" ]] && kept+=("$fk")
    done < <(grep -l -- '^answers-asks: ' "${files[@]}" 2>/dev/null || true)
    # keep the newest-first order the index gave, and each file's seen key beside it
    local ordered=() ordered_keys=() io
    for ((io = 0; io < ${#files[@]}; io++)); do
      for fk in "${kept[@]}"; do
        [[ "${files[$io]}" == "$fk" ]] && { ordered+=("$fk"); ordered_keys+=("${seen_keys[$io]}"); break; }
      done
    done
    files=("${ordered[@]}")
    seen_keys=("${ordered_keys[@]}")
  fi

  # --output json: one object per bulletin, for a verb that composes with the board
  if [[ "$OUTPUT" == "json" ]]; then
    local rows=() fj
    for fj in "${files[@]}"; do
      rows+=("$(jq -cn \
        --arg slug "$(__field "$fj" slug)" --arg tag "$(__field "$fj" for)" --arg author "$(__field "$fj" author)" \
        --arg said "$(__field "$fj" said-at)" --arg xat "$(__field "$fj" expires-at)" \
        --arg aa "$(__field "$fj" answers-asks)" --arg body "$(__body "$fj")" \
        '{slug: $slug, for: $tag, author: $author, saidAt: $said,
          expiresAt: (if $xat == "" or $xat == "null" then null else $xat end),
          answersAsks: (if $aa == "" then null else $aa end), body: $body}')")
    done
    if [[ ${#rows[@]} -eq 0 ]]; then echo '[]'; else printf '%s\n' "${rows[@]}" | jq -cs '.'; fi
    return 0
  fi

  # the subscriber forms, both compact:
  #   hook.onTalk — once per seat per post, silent when there is naught new
  #   hook.onBoot — every active bulletin, seen or not: a fresh, resumed, or compacted
  #                 session has no context, while the seen mark survives it. a post with
  #                 no expiry, shown once at a prompt, is otherwise gone after a compact.
  if [[ "$WHEN" == "hook.onTalk" || "$WHEN" == "hook.onBoot" ]]; then
    [[ ${#files[@]} -eq 0 ]] && return 0

    # drop what this seat has been shown (onTalk only). an absent mark means every one is new.
    # the mark is read once, as one newline-fenced string, so a key matches only a whole line
    local seen_file fresh=() keys=() k ik seen_text=$'\n' is_seen
    seen_file="$(__seen_file)"
    [[ -f "$seen_file" ]] && seen_text+="$(<"$seen_file")"$'\n'
    for ((ik = 0; ik < ${#files[@]}; ik++)); do
      k="${seen_keys[$ik]}"
      is_seen="false"
      [[ "$seen_text" == *$'\n'"$k"$'\n'* ]] && is_seen="true"
      if [[ "$WHEN" == "hook.onTalk" && "$is_seen" == "true" ]]; then continue; fi
      fresh+=("${files[$ik]}")
      # onBoot records what it shows too, so the next prompt does not repeat it
      [[ "$is_seen" == "false" ]] && keys+=("$k")
    done
    [[ ${#fresh[@]} -eq 0 ]] && return 0
    files=("${fresh[@]}")

    # a role subscriber reads its own tag and @all, so the header names both
    local label="all tags" i n=${#files[@]} br pad ei ea
    [[ -n "$TAG" ]] && label="$TAG"
    [[ -n "$TAG" && "$TAG" != "@all" ]] && label="$TAG + @all"
    if [[ "$WHEN" == "hook.onBoot" ]]; then
      echo "📢 bulletins for $label — $n active (the whole board, shown at every session start; each binds you now)"
    else
      echo "📢 bulletins for $label — $n new (shown once per post; retire one with 'rhx bulletin del --slug <slug>' once its expires-if has happened)"
    fi
    # one awk pass renders every post (header, expiry lines, body); a fork per field per
    # post once ran ~7 awk per post and timed out the hook on a full board.
    # a brief comes back as a marker line, so bash inlines it (sed, no awk)
    local bp top_get rline
    top_get="$(git rev-parse --show-toplevel 2>/dev/null)" || top_get="$PWD"
    while IFS= read -r rline; do
      if [[ "$rline" == $'\x1f'CLOSE$'\t'* ]]; then
        pad="${rline#$'\x1f'CLOSE$'\t'}"
        echo "   $pad   │"
        echo "   $pad   └─"
        continue
      fi
      if [[ "$rline" == $'\x1f'BRIEF$'\t'* ]]; then
        rline="${rline#$'\x1f'BRIEF$'\t'}"
        pad="${rline%%$'\t'*}"; bp="${rline#*$'\t'}"
        [[ -z "$bp" ]] && continue
        if [[ "$WHEN" == "hook.onBoot" ]]; then
          # a session that starts now boots its linked roles; the path alone keeps the boot lean
          echo "   $pad   │  📎 brief: $bp"
        elif [[ -f "$top_get/$bp" ]]; then
          # a --brief is inlined in full: the seat may have booted before it existed
          echo "   $pad   │  🔁 re-read in full — your session may predate it: $bp"
          # a blank brief line keeps no trail space
          sed -e "s/^/   $pad   │  │ /" -e 's/ $//' "$top_get/$bp"
        else
          echo "   $pad   │  🔁 re-read in full: $bp"
          echo "   $pad   │  │ (absent from this worktree: the post came from a branch that adds it; read it there)"
        fi
        continue
      fi
      printf '%s\n' "$rline"
    done < <(awk -v n="$n" '
      function val(line, k) { return substr(line, length(k) + 3) }
      function head() {
        if (shown) return
        shown = 1
        # the same tree the get form draws: each field a branch, the body a framed block under say
        print "   " br " " slug " — " author ", " substr(said, 1, 10)
        if (ea != "" && ea != "null") print "   " pad "├─ expires-at: " ea
        if (ei != "" && ei != "null") print "   " pad "├─ expires-if: " ei
        if (aa != "") print "   " pad "├─ refuses an ask that matches: " aa
        print "   " pad "└─ say"
        print "   " pad "   ├─"
        print "   " pad "   │"
      }
      function flush(   j) {
        if (i == 0) return
        head()
        for (j = 1; j <= nb; j++) printf "\037BRIEF\t%s\t%s\n", pad, briefs[j]
        # the frame closes after the briefs, which bash inlines inside it
        printf "\037CLOSE\t%s\n", pad
      }
      FNR == 1 {
        flush()
        i++
        br = (i == n) ? "└─" : "├─"; pad = (i == n) ? "   " : "│  "
        inbody = 0; shown = 0; nb = 0
        slug = ""; author = ""; said = ""; ei = ""; ea = ""; aa = ""
      }
      inbody { print "   " pad "   │  " $0; next }
      /^---$/ { inbody = 1; head(); next }
      index($0, "slug: ") == 1       && slug == ""   { slug = val($0, "slug") }
      index($0, "author: ") == 1     && author == "" { author = val($0, "author") }
      index($0, "said-at: ") == 1    && said == ""   { said = val($0, "said-at") }
      index($0, "expires-if: ") == 1 && ei == ""     { ei = val($0, "expires-if") }
      index($0, "expires-at: ") == 1 && ea == ""     { ea = val($0, "expires-at") }
      index($0, "answers-asks: ") == 1 && aa == ""   { aa = val($0, "answers-asks") }
      index($0, "brief: ") == 1 { briefs[++nb] = val($0, "brief") }
      END { flush() }
    ' "${files[@]}")

    # record them as seen. a failed write is a stderr line, never an exit 2:
    # the cost is a repeat at the next prompt, not a blocked turn.
    [[ ${#keys[@]} -eq 0 ]] && return 0
    local seen_dir; seen_dir="$(dirname "$seen_file")"
    if mkdir -p "$seen_dir" 2>/dev/null \
      && { [[ -f "$seen_dir/.gitignore" ]] || printf '*\n' > "$seen_dir/.gitignore"; } 2>/dev/null \
      && printf '%s\n' "${keys[@]}" >> "$seen_file" 2>/dev/null; then
      :
    else
      echo "💥 MalfunctionError: could not record the seen mark at $seen_file — these bulletins will show again at the next prompt" >&2
    fi
    return 0
  fi

  echo "🦫 on the board"
  echo ""
  echo "📢 bulletin get${TAG:+ --for $TAG}${INCLUDE:+ --include $INCLUDE}"
  if [[ ${#files[@]} -eq 0 ]]; then
    echo "   └─ naught posted${TAG:+ for $TAG}"
    return 0
  fi
  local i n=${#files[@]} br pad mark aa_line
  for ((i = 0; i < n; i++)); do
    f="${files[$i]}"
    br="├─"; pad="│  "
    if ((i == n - 1)); then br="└─"; pad="   "; fi
    mark=""
    __is_expired "$f" && mark=" ⌛ expired"
    echo "   $br $(__field "$f" slug)$mark"
    # each field is a child of its slug, one step under it; depth shows in glyphs, never in spaces
    echo "   $pad├─ for: $(__field "$f" for)"
    echo "   $pad├─ author: $(__field "$f" author)"
    echo "   $pad├─ said-at: $(__field "$f" said-at)"
    echo "   $pad├─ expires-at: $(__as_human_value "$(__field "$f" expires-at)")"
    echo "   $pad├─ expires-if: $(__as_human_value "$(__field "$f" expires-if)")"
    aa_line="$(__field "$f" answers-asks)"
    [[ -n "$aa_line" ]] && echo "   $pad├─ answers-asks: $aa_line"
    # the body is a text block under its say branch, framed as every treestruct frames text
    echo "   $pad└─ say"
    echo "   $pad   ├─"
    echo "   $pad   │"
    __body "$f" | sed "s/^/   $pad   │  /"
    echo "   $pad   │"
    echo "   $pad   └─"
  done
}

case "$VERB" in
  set) __bulletin_set ;;
  get) __bulletin_get ;;
  check) __bulletin_check ;;
  del) __bulletin_del ;;
esac
exit 0
