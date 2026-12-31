# catalog.of=foresight-rule

foresight = a jam is seen before it forms. a rule here guards the shepherd's record of the roadmap: its followups are tracked, its waits are read, its slips are ranked, its progress is posted, its day 0 is true. the failure is a stale record, and a task that slips behind it. root: `catalog.of=rule-subdomain`.

one line per rule: the claim, one read away beside this file at `<section>/<rule>.md`. sections are the noun each rule guards, then the skills that serve them.

## .followup

| rule | claim |
|---|---|
| `rule.always.track-the-followups-of-each-landed-pull` | each followup a landed pull leaves is a roadmap task, with gate and owner repo, the turn it merges |
| `rule.forbid.untracked-followups` | no followup of a landed pull lives only in its body, a thread, or a dream |

## .wait

| rule | claim |
|---|---|
| `rule.forbid.order-a-wait-unread` | never add or flip a wait between two pulls before you read what each carries |
| `rule.require.declapract-upgrade-before-work-in-a-stale-repo` | a repo over 3 months stale gets its upgrade first, and each other task in it waits on that |
| `rule.forbid.work-in-a-stale-repo-before-its-upgrade` | no task builds in a repo over 3 months stale before that upgrade lands |

## .slip

| rule | claim |
|---|---|
| `rule.require.rank-a-slip-by-the-buffer-left` | rank each slip by the buffer it has left: none left is a jam to clear now, some left is a jam seen ahead |
| `rule.forbid.unranked-slips` | never chase slips in the order they print, or by how long each was quiet |

the rules that then chase a slip clear it: `catalog.of=clearance-rule`, section "slip".

## .progress

| rule | claim |
|---|---|
| `rule.forbid.unposted-progress` | never leave the execution yield behind what the shepherd knows |
| `rule.require.post-progress-against-the-roadmap` | each status change is posted against the roadmap, the pulse it is known |

## .day0

| rule | claim |
|---|---|
| `rule.require.day0-is-tomorrow` | a roadmap's day 0 is the day after it is built, and every date counts from it |
| `rule.forbid.day0-other-than-tomorrow` | day 0 is never today, never past, never later than tomorrow |

## .skills

| skill | alarm | the act it asks |
|---|---|---|
| `roadmap.progress.set` | — | none: it posts each task's progress from its source, so the record is fresh |
| `roadmap.progress.get` | `start-late` · `shippable-late` · `release-late` | ask the coordinator what blocks it, and when it lands |
| `roadmap.pulse` | `route-blocked` · `route-idle` · `checks-red` · `upstream-stalled` | ask what unblocks it, again each day it stands |
| `roadmap.pulse` | `merge-premature` | say which task must merge first |
| `roadmap.pulse` | `merge-unread` | read its last head, and track each followup it leaves |
