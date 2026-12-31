#!/bin/bash

# .what = once the timestamp gate refuses a commit, name the fix, and this repo's rule on it
# .why  = the gate says "remove them", and never that a plain date passes; its words are the
#         practice's, and check.timestamps.lock.sh halts any edit of them here
# .how  = an exit trap around the gate. pre-commit sources this right before the gate, and drops
#         the trap right after. it only adds words: the gate's verdict and its exit code stand
# .note = retire this once the gate itself names a date as the fix
#         (ehmpathy/declapract-typescript-ehmpathy#1104)

# print the fix on a refusal (exit 2); a malfunction (exit 1) has its own words
timestamps_hint() {
  if [ "$?" -ne 2 ]; then return 0; fi
  printf '\n🥥 a plain date passes this gate\n' >&2
  printf '   ├─ fix: cut it to a datestamp (YYYY-MM-DD), or mask the time (THH:MM:SSZ); then stage again\n' >&2
  printf '   └─ rule: .agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md\n' >&2
}
trap timestamps_hint EXIT
