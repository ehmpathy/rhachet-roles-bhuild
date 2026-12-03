#!/usr/bin/env bash
######################################################################
# .what = a stop check of one rule: refuse (exit 2) a reply, or a wake reason of
#         the same turn (the reason of a ScheduleWakeup call), that holds work for
#         a superior's pick, unless each held item names a charter limit by line,
#         says the charter does not settle it, or names a human-only gate
#
# .why  = a seat on lent authority decides inside its charter and asks up only
#         above it (rule.forbid.hold-work-for-a-call-your-charter-holds). a
#         brief alone does not hold that line: a seat that reads "every thread
#         waits on a call from above" as a safe report parks all its work for
#         hours, and each item it holds is a power its charter already grants.
#         a phrase check cut from one such reply misses the next one's words,
#         so this check is keyed on the class: a hold for a pick from above,
#         refused unless the item names the limit or the gate
#
# usage (hook; claude runs it at Stop with the Stop json on stdin):
#   rhx collaborator.decision.hold.check
#   printf '%s\n' '<reply text>' | rhx collaborator.decision.hold.check
#   COLLABORATOR_REPLY_TEXT='<text>' rhx collaborator.decision.hold.check
#   rhx collaborator.decision.hold.check --help
#
# inputs (no flags but --help):
#   - stdin: a Stop json, as claude sends it, or a plain reply text
#   - COLLABORATOR_REPLY_TEXT: the reply text, read when stdin is empty
#
# example:
#   printf '%s\n' 'the reminder cure is your call' | rhx collaborator.decision.hold.check
#   → exit 2: held "the reminder cure is your call", and the fix
#
# the law:
#   - the texts judged: the reply (stdin; a Stop json is read down to its
#     last_assistant_message, else the last assistant text of the turn in its
#     transcript), and each wake reason of the turn (read from the transcript
#     end, back to the opener of the turn: the last user line that is no
#     tool_result and no "Stop hook feedback:"). a held wake reason is labeled so
#     on its row
#   - a Stop json with stop_hook_active true passes, so a turn is never wedged:
#     one false hit costs one re-sent reply
#   - quoted words are never read: a fenced block, a blockquote line, a "..." or
#     a curly-quote span, and a `code span`
#   - a hold line: the seat's own words that hold work for a pick from above.
#     the cues, by family:
#     - a wait on a call: "waits / held / parked / blocked on (a | your | the)
#       call / decision / answer / pick / choice / word"
#     - a wait on a party: "waits on you (the superior, the human)", "needs a
#       call / decision from you", "until you answer / reply / decide"
#     - a call handed up: "your call / pick / choice / decision", "the call is
#       yours", "yours to choose / pick / decide"
#     - a pick asked for: "pick / choose one / a / either / between" (not after
#       "I" or "we"), "do you want (me) to", "say the word"
#     - a hold named: "quiet hold"
#     - a negation (not, never, no, none, naught, zero, without) just before the
#       cue is no hold
#   - a hold list: a line that heads a list of calls for the party above
#     ("still held on you:", "five other calls are open:", "decisions for
#     you:", "pick one:") and the items under it (1. / 1) / - / * / (a)):
#     each item is a held item
#   - the exemption, per hold line or per list item: the item names a charter
#     limit by line ("charter line 133", "charter.md:132", "limits line 140"),
#     or says the charter does not settle the call ("no charter", "the charter is
#     silent on X", "a charter amendment": the one ask up a seat owes when its
#     charter is unclear), or a human-only gate (`--as approved`, `--as overruled`, a stone
#     approval, `git.commit.uses`, a commit quota, a release into prod, a pr
#     merge, `radio.uses`, `keyrack set` / `keyrack fill`, a credential). a list
#     whose every item is exempt passes, its head line too
#   - the refusal prints up to five held items, the fix, and the rule it enforces
#
# guarantee:
#   - a text with no cue word costs one stdin read and one regex test, no fork;
#     a Stop json costs one tail and one awk pass over the last 256 KiB of the
#     transcript (never the whole file), and one jq pass only when the payload
#     holds a cue word or the turn holds a wake reason. no network
#   - fails open on a read it cannot make (no jq, a stop json jq cannot parse, a
#     transcript it cannot read when the stop json holds no last_assistant_message):
#     a 💥 MalfunctionError and its fix on stderr, exit 0. a stop hook that exits 2
#     on its own fault would wedge every turn
#   - a transcript it cannot read beside a last_assistant_message is named the same
#     way, and the reply is still judged; only the turn's wake reasons go unjudged
#   - exit 0 = passed (prints naught of its own), or failed open (a
#     MalfunctionError on stderr) · 2 = refused (a ConstraintError on stderr)
######################################################################
# .note = through `rhachet run` (the bound hook), a fail-open's stderr line is lost: rhachet
#         (<=1.54.1) prints a skill's stderr on a non-zero exit alone, so the stop sees a quiet
#         pass, never a block. a direct run shows the line. the cure is rhachet's (.dream reseed)
set -uo pipefail

for a in "$@"; do
  case "$a" in
    --help|-h) awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; exit 0 ;;
  esac
done

# a read the check cannot make: name the fault and its fix on stderr, then pass. a stop hook that exits 2 on its own
# fault would wedge every turn of the seat, so the gate fails open, loud, and never silent
# .note = named args: failOpen why=<the fault> fix=<the fix> [child=<the tool's own error line>]
failOpen() {
  local why="" fix="" child="" pair
  for pair in "$@"; do
    case "$pair" in
      why=*) why="${pair#why=}" ;;
      fix=*) fix="${pair#fix=}" ;;
      child=*) child="${pair#child=}" ;;
    esac
  done
  echo "💥 MalfunctionError: $why; this stop is not judged" >&2
  [[ -n "$child" ]] && echo "   ├─ $child" >&2
  echo "   └─ fix: $fix" >&2
  exit 0
}

# a part of the read the check cannot make while the reply itself can still be judged: name it loud, then go on
# .note = named args: warnRead why=<the fault> fix=<the fix>
warnRead() {
  local why="" fix="" pair
  for pair in "$@"; do
    case "$pair" in
      why=*) why="${pair#why=}" ;;
      fix=*) fix="${pair#fix=}" ;;
    esac
  done
  echo "💥 MalfunctionError: $why; the wake reasons of this turn are not judged" >&2
  echo "   └─ fix: $fix" >&2
  WARNED=1
}
WARNED=0

payload=""
if [[ ! -t 0 ]]; then IFS= read -r -d '' payload || true; fi
[[ "$payload" =~ [^[:space:]] ]] || payload="${COLLABORATOR_REPLY_TEXT:-}"
[[ "$payload" =~ [^[:space:]] ]] || exit 0

# the -ing tail of the verb forms the patterns match, held apart so the words read as stems
G='ing'

is_stop=0 text="$payload" transcript=""
if [[ "$payload" == '{'* ]] && [[ "$payload" == *'"transcript_path"'* || "$payload" == *'"session_id"'* || "$payload" == *'"hook_event_name"'* || "$payload" == *'"last_assistant_message"'* ]]; then
  is_stop=1
  [[ "$payload" =~ \"stop_hook_active\"[[:space:]]*:[[:space:]]*true ]] && exit 0
fi

# the cue gate: a plain text with no cue word passes with no fork
shopt -s nocasematch
cue_re='call|pick|choose|choice|decision|decide|quiet[[:space:]]+hold|say[[:space:]]+the[[:space:]]+word|wait|held|until[[:space:]]+(you|he|she)|do[[:space:]]+you[[:space:]]+want'
if (( ! is_stop )) && [[ ! "$payload" =~ $cue_re ]]; then shopt -u nocasematch; exit 0; fi
shopt -u nocasematch

reasons=()
if (( is_stop )); then
  # the reply is the payload's own last_assistant_message; the transcript is read only as its last 256 KiB, in one awk pass.
  # jq forks only when the payload holds a cue word or the tail holds a wake reason of the turn
  text=""
  re_tpath='"transcript_path"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)"'
  if [[ "$payload" =~ $re_tpath ]]; then transcript="${BASH_REMATCH[1]//\\\//\/}"; transcript="${transcript//\\\\/\\}"; fi
  has_last=0
  [[ "$payload" =~ \"last_assistant_message\"[[:space:]]*:[[:space:]]*\"[^\"] ]] && has_last=1
  tx_last=""
  # a transcript the stop json names but this check cannot read is a fault, never an empty turn: with no
  # last_assistant_message there is naught left to judge (fail open), else the reply is still judged (warn, go on)
  tx_fix="the stop json names transcript_path=$transcript; check that file exists and this seat can read it"
  tx_out=""
  tx_ok=0
  if [[ -n "$transcript" ]]; then
    if [[ ! -r "$transcript" ]]; then
      (( has_last )) || failOpen why="the transcript cannot be read" fix="$tx_fix"
      warnRead why="the transcript cannot be read" fix="$tx_fix"
    elif ! command -v tail >/dev/null || ! command -v awk >/dev/null; then
      (( has_last )) || failOpen why="tail or awk is absent" fix="install coreutils and awk"
      warnRead why="tail or awk is absent" fix="install coreutils and awk"
    else
      tx_ok=1
    fi
  fi
  if (( tx_ok )); then
    # the turn, read forward over the tail: a user line that is no tool result and no stop hook feedback opens a turn and
    # drops what came before it, so a wake reason of an earlier turn is never judged again. out: one `R<tab><reason>` line
    # per ScheduleWakeup of the turn, then `T<tab><the last assistant text>` when the payload held no last_assistant_message.
    # the pipeline runs in a capture under pipefail, so a tail or awk fault shows in its status rather than read as no turn
    # a canary: a tail that holds lines but no line this pass knows means the transcript shape drifted, and prints `X`
    if ! tx_out="$(tail -c 262144 -- "$transcript" | LC_ALL=C awk -v want_text="$(( ! has_last ))" '
      NF { total++ }
      /"type": ?"(assistant|user)"/ { known++ }
      /"type": ?"assistant"/ {
        if (/"name": ?"ScheduleWakeup"/ && match($0, /"reason": ?"([^"\\]|\\.)*"/)) {
          s = substr($0, RSTART, RLENGTH); sub(/^"reason": ?"/, "", s); sub(/"$/, "", s); gsub(/\t/, " ", s); r[++n] = s
        }
        if (want_text == 1 && match($0, /"type": ?"text", ?"text": ?"([^"\\]|\\.)*"/)) {
          s = substr($0, RSTART, RLENGTH); sub(/^"type": ?"text", ?"text": ?"/, "", s); sub(/"$/, "", s); gsub(/\t/, " ", s); t = s
        }
        next
      }
      /"type": ?"user"/ { if (/"tool_use_id"/ || /Stop hook feedback:/) next; n = 0; t = "" }
      END { if (total > 0 && known == 0) print "X\t"; for (i = 1; i <= n; i++) print "R\t" r[i]; if (t != "") print "T\t" t }')"; then
      (( has_last )) || failOpen why="the transcript tail could not be read" fix="$tx_fix"
      warnRead why="the transcript tail could not be read" fix="$tx_fix"
      tx_out=""
    fi
    tx_drift=0
    while IFS=$'\t' read -r kind val; do
      case "$kind" in R) reasons+=("$val") ;; T) tx_last="$val" ;; X) tx_drift=1 ;; esac
    done <<<"$tx_out"
    if (( tx_drift )); then
      drift_why="the transcript tail holds no assistant or user line, so its shape may have drifted"
      drift_fix="read the transcript at transcript_path=$transcript; align this check's line patterns to its shape"
      (( has_last )) || failOpen why="$drift_why" fix="$drift_fix"
      warnRead why="$drift_why" fix="$drift_fix"
    fi
  fi
  # the cue gate of a stop: no wake reason of the turn and no cue word in the payload is a pass, with no jq fork
  shopt -s nocasematch
  if (( ${#reasons[@]} == 0 )) && [[ ! "$payload" =~ $cue_re ]] && { (( has_last )) || [[ ! "$tx_last" =~ $cue_re ]]; }; then shopt -u nocasematch; exit 0; fi
  shopt -u nocasematch
  if (( has_last )); then
    command -v jq >/dev/null || failOpen why="jq is absent" fix="install jq (apt install jq · brew install jq)"
    # jq's own error is caught, so the header opens the stream and jq's line rides under it as a child
    text="$(jq -j '.last_assistant_message // ""' <<<"$payload" 2>/dev/null)" || failOpen why="jq could not read last_assistant_message from the stop json" child="$(jq -j '.' <<<"$payload" 2>&1 >/dev/null | head -n 1)" fix="read the stop json the hook was handed; a payload jq cannot parse is a harness defect"
  elif [[ -n "$tx_last" ]]; then
    text="$(printf '%b' "${tx_last//\\\"/\"}")"
  fi
fi

# the texts judged: the reply lines of the seat's own (no fenced block, no blockquote line), then each wake reason as one line
mapfile -t LINES < <(awk '/^[[:space:]]*```/ { fenced = !fenced; next } fenced { next } $0 !~ /^[[:space:]]*>/ { print }' <<<"$text")
# the index where the wake reasons begin, so a held row can name which text it came from
FROM_WAKE=${#LINES[@]}
for r in "${reasons[@]}"; do
  r="${r//\\n/ }"; r="${r//\\\"/\"}"
  LINES+=("" "$r" "")
done
(( ${#LINES[@]} > 0 )) || exit 0

# sets the global OWN to the words of one line that are the seat's own: no "..." quote, no curly quote, no `code span`.
# .note = it sets a global rather than echo, so each cue line costs no subshell fork; the caller reads OWN at once
re_own_dq='"[^"]*"' re_own_cq='“[^”]*”' re_own_bt='`[^`]*`'
setOwnWords() {
  OWN="$1"
  while [[ "$OWN" =~ $re_own_dq ]]; do OWN="${OWN/"${BASH_REMATCH[0]}"/}"; done
  while [[ "$OWN" =~ $re_own_cq ]]; do OWN="${OWN/"${BASH_REMATCH[0]}"/}"; done
  while [[ "$OWN" =~ $re_own_bt ]]; do OWN="${OWN/"${BASH_REMATCH[0]}"/}"; done
}

W='[^[:alnum:]]'
AP="('|’)"
above="(you|your[[:space:]]+superior|the[[:space:]]+superior|the[[:space:]]+party[[:space:]]+above|the[[:space:]]+human|the[[:space:]]+lead|him|her)"
whose="(a|your|the|his|her|the[[:space:]]+superior${AP}s|the[[:space:]]+human${AP}s)"
hold_verb="(wait|waits|waited|wait${G}|held|hold|holds|hold${G}|parked|park|pend${G}|blocked|gated|queued|stuck)"
ask_noun="(call|calls|decision|decisions|answer|answers|pick|picks|choice|choices|reply|word|rul${G}|say-so)"
hold_res=(
  "(^|$W)${hold_verb}[[:space:]]+(on|for|until)[[:space:]]+(${whose}[[:space:]]+)?${ask_noun}($W|\$)"
  "(^|$W)${hold_verb}[[:space:]]+(on|for)[[:space:]]+${above}($W|\$)"
  "(^|$W)(needs?|owes?|awaits?|await${G})[[:space:]]+${whose}[[:space:]]+${ask_noun}([[:space:]]+(from|of)[[:space:]]+${above})?($W|\$)"
  "(^|$W)(your|his|her|the[[:space:]]+superior${AP}s|the[[:space:]]+human${AP}s)[[:space:]]+(call|pick|choice|decision|rul${G})($W|\$)"
  "(^|$W)(the[[:space:]]+)?(call|choice|decision|pick)[[:space:]]+is[[:space:]]+(yours|his|hers)($W|\$)"
  "(^|$W)(yours|his|hers)[[:space:]]+to[[:space:]]+(choose|pick|decide|call|settle)($W|\$)"
  "(^|$W)(pick|choose)[[:space:]]+(one|a|an|either|between|which)($W|\$)"
  "(^|$W)quiet[[:space:]]+(hold|tick)($W|\$)"
  "(^|$W)say[[:space:]]+the[[:space:]]+word($W|\$)"
  "(^|$W)until[[:space:]]+(you|he|she|the[[:space:]]+superior|the[[:space:]]+human)[[:space:]]+(answer|answers|reply|replies|decide|decides|choose|chooses|pick|picks|respond|responds|rule|rules)($W|\$)"
  "(^|$W)do[[:space:]]+you[[:space:]]+want[[:space:]]+(me[[:space:]]+)?to($W|\$)"
)
# a negation just before the cue: no hold ("no thread waits on your call"); "I pick one" is the seat's own act
hold_neg_re="((^|$W)(not|never|no|none|naught|zero|without|nor)|n${AP}?t)([[:space:]]+[[:alnum:]_.-]+){0,3}[[:space:]]*\$"
self_re="(^|$W)(i|we|i${AP}ll|we${AP}ll|i[[:space:]]+will|we[[:space:]]+will|i[[:space:]]+now|i${AP}d)[[:space:]]*\$"
# a call, answer, or reply sent to or from a party that is not above is a machine round trip, no hold
# ("blocked on a call to the registry", "a reply from ci"); one to or from a party above still holds
peer_re='^[[:space:]]*(to|from)[[:space:]]+((the|a|an)[[:space:]]+)?([[:alnum:]_.-]+)'
party_above_re='^(you|your|yours|him|her|me|us|above|superior|superiors|party|human|humans|lead|commander|boss)$'
# a cue possessed by a party above ("your call to ship") holds, whatever follows it
whose_above_re="(^|$W)(your|his|her|the[[:space:]]+superior${AP}s|the[[:space:]]+human${AP}s)[[:space:]]"

list_head_res=(
  "(^|$W)(still[[:space:]]+)?${hold_verb}[[:space:]]+on[[:space:]]+${above}[[:space:]]*[:*]"
  "(^|$W)((one|two|three|four|five|six|seven|eight|nine|[0-9]+)[[:space:]]+)?(other[[:space:]]+)?(calls|decisions|asks|questions|choices)[[:space:]]+(are[[:space:]]+)?(open|owed|left|for[[:space:]]+you|of[[:space:]]+yours|from[[:space:]]+you)"
  "(^|$W)(open|owed)[[:space:]]+(calls|decisions|asks)[[:space:]]*[:*]"
  "(^|$W)(decisions?|calls?|asks?)[[:space:]]+(for|from|of)[[:space:]]+${above}[[:space:]]*[:*]"
  "(^|$W)(pick|choose)[[:space:]]+(one|a|an|either)[^:]{0,60}:"
)
item_re='^[[:space:]]*([0-9]+[.)]|[-*•]|\(?[a-z0-9]\))[[:space:]]+'

limit_re="charter[^.;]{0,60}(line|lines|l\.?)[[:space:]]*[0-9]+|charter[[:alnum:]._-]*\.md:[0-9]+|limits?[[:space:]]+(line|lines)[[:space:]]*[0-9]+"
# a charter that does not settle the call: the one ask up the delegate stance owes (rule.always.ask-up-when-unsure-of-a-grant)
limit_re+="|(^|$W)no[[:space:]]+charter($W|\$)|charter[^.;]{0,40}(is[[:space:]]+(silent|absent)|names[[:space:]]+no|does[[:space:]]+not[[:space:]]+name)|charter[[:space:]]+amendment"
gate_re="--as[[:space:]]+(approved|overruled|forced)|stone[[:space:]]+approval|git\.commit\.uses|commit[[:space:]]+quota|release[[:space:]]+(auth|authori[sz]ation|into[[:space:]]+prod|to[[:space:]]+prod)|(pr|pull)[[:space:]]+merge|merge[[:space:]]+(of[[:space:]]+)?(the[[:space:]]+|this[[:space:]]+)?(pr|pull)|radio\.uses|radio[[:space:]]+push[[:space:]]+permission|keyrack[[:space:]]+(set|fill)|credential"

# rc 0 when the line names a charter limit by line or a human-only gate (read on the whole line, quotes and code spans kept)
isExempt() { [[ "$1" =~ $limit_re || "$1" =~ $gate_re ]]; }

# sets the global CLAUSE to the ;-bound clause of line $1 that holds the hold cue $2, so a limit or gate named in
# another clause ("waits on your pick; the credential is fine") exempts no hold. a cue the line does not hold
# verbatim (it spanned a quote) leaves the whole line
setClauseOfHit() {
  local line="$1" hit="$2" pre post
  # the cue's edge char may be the `;` itself; trim it, so the cut stops at that clause bound
  hit="${hit#;}" hit="${hit%;}"
  CLAUSE="$line"
  [[ -n "$hit" && "$line" == *"$hit"* ]] || return 0
  pre="${line%%"$hit"*}" post="${line#*"$hit"}"
  CLAUSE="${pre##*;}${hit}${post%%;*}"
}

# rc 0 when the words after a hold cue (post=...) send it to or from a party that is not above
isMachineRoundTrip() {
  local post="${1#post=}"
  [[ "$post" =~ $peer_re ]] || return 1
  [[ ! "${BASH_REMATCH[4]}" =~ $party_above_re ]]
}

# rc 0 on a hold cue in the own words $1 with no negation, and no "I" or "we" for a pick cue, just before it
isHold() {
  local own="$1" re hit pre
  for re in "${hold_res[@]}"; do
    [[ "$own" =~ $re ]] || continue
    hit="${BASH_REMATCH[0]}"
    pre="${own%%"$hit"*}"
    [[ "$pre" =~ $hold_neg_re ]] && continue
    [[ "$hit" =~ (pick|choose) && "$pre" =~ $self_re ]] && continue
    [[ ! "$hit" =~ $whose_above_re ]] && isMachineRoundTrip post="${own#*"$hit"}" && continue
    HOLD_HIT="$hit"
    return 0
  done
  return 1
}
isListHead() {
  local own="$1" re
  for re in "${list_head_res[@]}"; do [[ "$own" =~ $re ]] && return 0; done
  return 1
}

# sets the global HELD to one held line as the refusal shows it: its list marker and markdown bold cut, so the
# row under its tree glyph reads as plain words, capped at 140 chars
re_held_marker='^([0-9]+[.)]|[-*•]|\(?[a-z0-9]\))[[:space:]]+'
setHeldOfLine() {
  HELD="${1#"${1%%[![:space:]]*}"}"
  [[ "$HELD" =~ $re_held_marker ]] && HELD="${HELD#"${BASH_REMATCH[0]}"}"
  HELD="${HELD//\*\*/}"
  HELD="${HELD:0:140}"
}

shopt -s nocasematch
held=()
n=${#LINES[@]}
i=0
while (( i < n )); do
  line="${LINES[i]}"
  if [[ ! "$line" =~ [^[:space:]] || ! "$line" =~ $cue_re ]]; then i=$((i + 1)); continue; fi
  setOwnWords "$line"
  if isListHead "$OWN"; then
    # the items under the head: list lines, up to the first line that is no item (a blank line between items is kept)
    j=$((i + 1)) items=0
    while (( j < n )); do
      item="${LINES[j]}"
      if [[ "$item" =~ $item_re ]]; then
        items=$((items + 1))
        isExempt "$item" || { setHeldOfLine "$item"; held+=("held: \"$HELD\""); }
        j=$((j + 1)); continue
      fi
      if [[ ! "$item" =~ [^[:space:]] ]] && (( j + 1 < n )) && [[ "${LINES[j + 1]}" =~ $item_re ]]; then j=$((j + 1)); continue; fi
      break
    done
    if (( items > 0 )); then i=$j; continue; fi
  fi
  HOLD_HIT=""
  if isHold "$OWN"; then
    setClauseOfHit "$line" "$HOLD_HIT"
    if ! isExempt "$CLAUSE"; then
      setHeldOfLine "$line"
      (( i >= FROM_WAKE )) && held+=("held, in a wake reason: \"$HELD\"") || held+=("held: \"$HELD\"")
    fi
  fi
  i=$((i + 1))
done
shopt -u nocasematch

(( ${#held[@]} > 0 )) || exit 0

{
  # a malfunction tree printed above ends there; a blank line sets this tree apart
  (( WARNED )) && echo ""
  echo "✋ ConstraintError: this reply holds work for a pick from above, with no charter limit or human-only gate named"
  for l in "${held[@]:0:5}"; do echo "   ├─ $l"; done
  (( ${#held[@]} > 5 )) && echo "   ├─ ... and $(( ${#held[@]} - 5 )) more"
  echo "   └─ fix"
  echo "      ├─ each item is yours to settle: pick your own option now, act on it, report the act and its why"
  echo "      ├─ only these go up, one precise ask each"
  echo "      │  ├─ an item behind a charter limit, named by line (\"charter line 133\")"
  echo "      │  ├─ an item the charter does not settle (\"the charter is silent on X\"), with a charter amendment"
  echo "      │  └─ an item behind a human-only gate, named with the exact command the human runs"
  echo "      │     └─ gates: --as approved, a commit quota, a release, radio.uses, keyrack set, a credential"
  echo "      ├─ keep work on every other thread in the same turn: a quiet hold of all threads is never a valid tick"
  echo "      └─ see: rule.forbid.hold-work-for-a-call-your-charter-holds"
} >&2
exit 2
