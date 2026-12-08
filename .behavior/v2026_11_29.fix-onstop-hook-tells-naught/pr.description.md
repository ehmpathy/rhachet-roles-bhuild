fixes #757

## what this builds

at a seat's stop, every QUEUED `in` text for it is now **told**, **named unsaid with a reason and a cure**, or **owned by a live daemon say** this instant. the hook is silent only when none waits that this stop could tell or name.

each silent exit the old hook had, and its cure:

| silent exit | cure |
|---|---|
| a fault printed one line, exit 0 | a fault with texts in the tree exits 2 with a why-not; a double fault lands in the tree's phone log, since an exit-0 stderr reaches no reader |
| the 90s roster read outlasted the 30s hook | the stop's roster read gives up at 20s, then a disk-only why-not |
| a slugless or absent seat read an empty mailbox as "no texts" | the stop looks past its own mailbox to seats no live clone owns |
| a clone older than the tree's rhachet bundle (the #757 seat) | the why-not says the clone predates the bundle, with both dates and the relaunch cure |
| no `RHACHET_CLONE_SERIAL` returned silent | silent only if the tree has no queued text |
| a live claim or an unreadable record was skipped | a live claim stays the daemon's; an unreadable record is named with its path |

a seat is never trapped: a why-not is named once per (text, reason) per session, via a ledger beside the mailboxes, and never on a stop claude already blocked (`stop_hook_active`, read from the Stop payload).

## why it works

- **stale bundle**: `[case2]` of `blackbox/role=dispatcher/hook.phone.onStop.acceptance.test.ts` runs a slugless clone spawned before the tree's `node_modules/rhachet/bin/*.bc` → exit 2, the stale-bundle why, both dates, the relaunch cure
- **current bundle**: `[case1]` runs a slow and a failed roster → exit 2 in under 30s, never 124; then all texts told and DELIVERED; then silence. `[case3]` runs a slugless clone on the current bundle → no stale claim
- every journey runs through rhachet's real `hooks.dispatch.sh` at the declared 30s budget; `[case0]` proves `rhachet roles init` writes that exact hook. 63 acceptance thens, 11 snapshots
- edges: no serial, an unknown serial, an empty tree, a hook fault, a double fault, a drifted payload, a cwd outside any git tree

## not in this pr

- `radio.task.push.via-gh-issues` (14 acceptance thens) and 2 integration thens need `EHMPATH_BEAVER_GITHUB_TOKEN`, absent on the grove that ran them
- grovework t5/t6 red on a grove whose login is `camper`; out of scope, caught as `.dream/v2026_12_02.fix.grovework-test-pins-the-ssh-login.md`

## pushback footnote

- the `declapract-typescript-ehmpathy` 0.51.1 timestamp gate — that practice release — overturned by 9 `check.timestamps` reds plus ecowork `[case46]`: its gate drops the `.eco/*` exemption and refuses `.eco/priority.csv`; kept at 0.50.0, upstream gap caught as `.dream/v2026_11_29.reseed.timestamp-gate-practice-lacks-the-eco-exemption.md`
- the told header's verb (`N texts <verb> for you`) — #572, `asPhoneTextsToldAtStop.ts` — overturned by this repo's term blocklist, which refused every write that carried the word; it now reads `N texts were queued for you`, past tense, since `queued for you, 1 told` read as a contradiction to the ergonomist lane
