#!/usr/bin/env bash
######################################################################
# .what = a stop check of one rule: refuse (exit 2) a reply, or the reason of a
#         ScheduleWakeup call of the same turn, that holds work for a superior's
#         pick, unless each held item names a charter limit by line or a
#         human-only gate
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
# the law:
#   - the texts judged: the reply (stdin; a Stop json is read down to its
#     last_assistant_message, else the last assistant text of the turn in its
#     transcript), and the reason of each ScheduleWakeup call of the turn (read
#     from the transcript end, back to the opener of the turn: the last user line
#     that is no tool_result and no "Stop hook feedback:")
#   - a Stop json with stop_hook_active true passes, so a turn is never wedged:
#     one false hit costs one re-sent reply
#   - quoted words are never read: a fenced block, a blockquote line, a "..." or
#     a curly-quote span, and a `code span`
#   - a hold line: the seat's own words that hold work for a pick from above.
#     the cues: "waits / held / parked / blocked on (a | your | the) call /
#     decision / answer / pick / choice / word", "waits on you (the superior,
#     the human)", "needs a call / decision from you", "your call / pick /
#     choice / decision", "the call is yours", "yours to choose / pick /
#     decide", "pick / choose one / a / either / between" (not after "I" or
#     "we"), "quiet hold", "say the word", "until you answer / reply / decide",
#     "do you want (me) to". a negation (not, never, no, none, naught, zero,
#     without) just before the cue is no hold
#   - a hold list: a line that heads a list of calls for the party above
#     ("still held on you:", "five other calls are open:", "decisions for
#     you:", "pick one:") and the items under it (1. / 1) / - / * / (a)):
#     each item is a held item
#   - the exemption, per hold line or per list item: the item names a charter
#     limit by line ("charter line 133", "charter.md:132", "limits line 140")
#     or a human-only gate (`--as approved`, `--as overruled`, a stone
#     approval, `git.commit.uses`, a commit quota, a release into prod, a pr
#     merge, `radio.uses`, `keyrack set` / `keyrack fill`, a credential). a list
#     whose every item is exempt passes, its head line too
#   - the refusal prints its rule id, up to five held items, and the fix
#
# guarantee:
#   - a text with no cue word costs one stdin read and one regex test, no fork;
#     a Stop json costs one tail and one awk pass over the last 256 KiB of the
#     transcript (never the whole file), and one jq pass only when the payload
#     holds a cue word or the turn holds a wake reason. no network
#   - fails open on a read it cannot make (no jq): one stderr note, exit 0
#   - exit 0 = passed (prints naught) · 2 = refused (a ConstraintError on stderr)
######################################################################
set -uo pipefail

for a in "$@"; do
  case "$a" in
    --help|-h) awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; exit 0 ;;
  esac
done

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
  if [[ -n "$transcript" && -f "$transcript" ]]; then
    # the turn, read forward over the tail: a user line that is no tool result and no stop hook feedback opens a turn and
    # drops what came before it, so a wake reason of an earlier turn is never judged again. out: one `R<tab><reason>` line
    # per ScheduleWakeup of the turn, then `T<tab><the last assistant text>` when the payload held no last_assistant_message
    while IFS=$'\t' read -r kind val; do
      case "$kind" in R) reasons+=("$val") ;; T) tx_last="$val" ;; esac
    done < <(tail -c 262144 -- "$transcript" 2>/dev/null | LC_ALL=C awk -v want_text="$(( ! has_last ))" '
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
      END { for (i = 1; i <= n; i++) print "R\t" r[i]; if (t != "") print "T\t" t }')
  fi
  # the cue gate of a stop: no wake reason of the turn and no cue word in the payload is a pass, with no jq fork
  shopt -s nocasematch
  if (( ${#reasons[@]} == 0 )) && [[ ! "$payload" =~ $cue_re ]] && { (( has_last )) || [[ ! "$tx_last" =~ $cue_re ]]; }; then shopt -u nocasematch; exit 0; fi
  shopt -u nocasematch
  if (( has_last )); then
    command -v jq >/dev/null || { echo "collaborator.decision.hold.check: jq is absent; the stop is not held" >&2; exit 0; }
    text="$(jq -j '.last_assistant_message // ""' <<<"$payload")" || text=""
  elif [[ -n "$tx_last" ]]; then
    text="$(printf '%b' "${tx_last//\\\"/\"}")"
  fi
fi

# the texts judged: the reply lines of the seat's own (no fenced block, no blockquote line), then each wake reason as one line
mapfile -t LINES < <(awk '/^[[:space:]]*```/ { fenced = !fenced; next } fenced { next } $0 !~ /^[[:space:]]*>/ { print }' <<<"$text")
for r in "${reasons[@]}"; do
  r="${r//\\n/ }"; r="${r//\\\"/\"}"
  LINES+=("" "$r" "")
done
(( ${#LINES[@]} > 0 )) || exit 0

# the words of one line that are the seat's own: no "..." quote, no curly quote, no `code span` (builtins, no fork)
re_own_dq='"[^"]*"' re_own_cq='“[^”]*”' re_own_bt='`[^`]*`'
asOwnWords() {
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

list_head_res=(
  "(^|$W)(still[[:space:]]+)?${hold_verb}[[:space:]]+on[[:space:]]+${above}[[:space:]]*[:*]"
  "(^|$W)((one|two|three|four|five|six|seven|eight|nine|[0-9]+)[[:space:]]+)?(other[[:space:]]+)?(calls|decisions|asks|questions|choices)[[:space:]]+(are[[:space:]]+)?(open|owed|left|for[[:space:]]+you|of[[:space:]]+yours|from[[:space:]]+you)"
  "(^|$W)(open|owed)[[:space:]]+(calls|decisions|asks)[[:space:]]*[:*]"
  "(^|$W)(decisions?|calls?|asks?)[[:space:]]+(for|from|of)[[:space:]]+${above}[[:space:]]*[:*]"
  "(^|$W)(pick|choose)[[:space:]]+(one|a|an|either)[^:]{0,60}:"
)
item_re='^[[:space:]]*([0-9]+[.)]|[-*•]|\(?[a-z0-9]\))[[:space:]]+'

limit_re="charter[^.;]{0,60}(line|lines|l\.?)[[:space:]]*[0-9]+|charter[[:alnum:]._-]*\.md:[0-9]+|limits?[[:space:]]+(line|lines)[[:space:]]*[0-9]+"
gate_re="--as[[:space:]]+(approved|overruled|forced)|stone[[:space:]]+approval|git\.commit\.uses|commit[[:space:]]+quota|release[[:space:]]+(auth|authori[sz]ation|into[[:space:]]+prod|to[[:space:]]+prod)|(pr|pull)[[:space:]]+merge|merge[[:space:]]+(of[[:space:]]+)?(the[[:space:]]+|this[[:space:]]+)?(pr|pull)|radio\.uses|radio[[:space:]]+push[[:space:]]+permission|keyrack[[:space:]]+(set|fill)|credential"

# rc 0 when the line names a charter limit by line or a human-only gate (read on the whole line, quotes and code spans kept)
isExempt() { [[ "$1" =~ $limit_re || "$1" =~ $gate_re ]]; }

# rc 0 on a hold cue in the own words $1 with no negation, and no "I" or "we" for a pick cue, just before it
isHold() {
  local own="$1" re hit pre
  for re in "${hold_res[@]}"; do
    [[ "$own" =~ $re ]] || continue
    hit="${BASH_REMATCH[0]}"
    pre="${own%%"$hit"*}"
    [[ "$pre" =~ $hold_neg_re ]] && continue
    [[ "$hit" =~ (pick|choose) && "$pre" =~ $self_re ]] && continue
    return 0
  done
  return 1
}
isListHead() {
  local own="$1" re
  for re in "${list_head_res[@]}"; do [[ "$own" =~ $re ]] && return 0; done
  return 1
}

shopt -s nocasematch
held=()
n=${#LINES[@]}
i=0
while (( i < n )); do
  line="${LINES[i]}"
  if [[ ! "$line" =~ [^[:space:]] || ! "$line" =~ $cue_re ]]; then i=$((i + 1)); continue; fi
  asOwnWords "$line"
  trimmed="${line#"${line%%[![:space:]]*}"}"
  if isListHead "$OWN"; then
    # the items under the head: list lines, up to the first line that is no item (a blank line between items is kept)
    j=$((i + 1)) items=0
    while (( j < n )); do
      item="${LINES[j]}"
      if [[ "$item" =~ $item_re ]]; then
        items=$((items + 1))
        isExempt "$item" || { t="${item#"${item%%[![:space:]]*}"}"; held+=("${t:0:140}"); }
        j=$((j + 1)); continue
      fi
      if [[ ! "$item" =~ [^[:space:]] ]] && (( j + 1 < n )) && [[ "${LINES[j + 1]}" =~ $item_re ]]; then j=$((j + 1)); continue; fi
      break
    done
    if (( items > 0 )); then i=$j; continue; fi
  fi
  if isHold "$OWN" && ! isExempt "$line"; then held+=("${trimmed:0:140}"); fi
  i=$((i + 1))
done
shopt -u nocasematch

(( ${#held[@]} > 0 )) || exit 0

{
  echo "✋ ConstraintError: this reply holds work for a pick from above, with no charter limit or human-only gate named"
  for l in "${held[@]:0:5}"; do echo "   ├─ rule decision-hold: \"$l\""; done
  (( ${#held[@]} > 5 )) && echo "   ├─ ... and $(( ${#held[@]} - 5 )) more"
  echo "   └─ fix: each item is yours to settle. pick your own option now, act on it, and report the act and its why."
  echo "      only an item behind a charter limit goes up, and it names that limit by line (\"charter line 133\"),"
  echo "      or an item behind a human-only gate (--as approved, a commit quota, a release, radio.uses, keyrack set,"
  echo "      a credential), named with the exact command the human runs. keep work on every other thread in the"
  echo "      same turn: a quiet hold of all threads is never a valid tick"
  echo "      see: rule.forbid.hold-work-for-a-call-your-charter-holds"
} >&2
exit 2
