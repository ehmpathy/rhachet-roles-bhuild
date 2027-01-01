# evidence — the sock contract, fulfilled by a pnpm patch of rhachet

for the rhachet crew. this repo needs the sock contract from `beav/feat-mech-budgets-quarantine-via-daemon-framework` before it ships. a `pnpm patch` adds the behavior the briefs name, and this file records how, and where each brief left a gap.

status: **deferred** (F26). the rhachet tree has the sock contract as briefs only, and this plan binds no socket in production, so a patch would fail every live text. the seam keeps its inbox findsert until rhachet ships socks; the swap is caught in `.dream/v2026_12_20.feat.phone-sock-hand-off.md`, and the gap table is settled against what ships.

## .the plan

```sh
rhx pnpm.patch begin  --package rhachet@<exact version>
# edit the files in .temp/pnpm.patch/rhachet@<exact version>/
rhx pnpm.patch commit --package rhachet@<exact version>
rhx pnpm.patch sync --frozen
```

## .the behavior the patch adds, from their briefs

| from the brief | the patch adds |
|---|---|
| `catalog.of=mech.kind=sock` — the declaration | `socks: [{ slug, skill, budget?, ledger?, rate? }]` read from a role's build |
| the install | a unix socket per tree copy, mode 0600, under `.agent/.socks/repo=<repo>/role=<role>/<slug>.sock` |
| the address | `rhx roles socks event set --into-sock <sock> [--for-tree <dir>] [--for-clone @:<clone>] --what @stdin` |
| the event line | `{ id, body }`, one json object per line, reply `{kept}` / `{repeat}` / `{refused}` |
| the ledger | `<slug>.ledger/` beside the socket; dedupe by `id`; status `kept`, `ran`, `failed`, or `quarantined` |
| the checks | well-formed, new, small, within rate, inert |
| the run | one run per event, oldest first, under a lock on disk, `RHX_SOCK_FOR` in env |
| `mech.yml` | the generated inventory of keeps, socks, and skills |

## .what the patch leaves out, and why

- the os socket unit (F47 in their tree): the patch binds the socket from a process the test starts, so a laptop with no systemd user manager is not blocked on it. the production bind stays theirs
- budgets, strikes, and the event quarantine: the patch keeps the ledger status and the three tries; the cgroup budgets are theirs
- clone copies (`--for-clone`): the phone addresses a tree's copy only

## .the gap table

| # | where the brief is silent or open | what the patch assumed | status |
|---|---|---|---|
| G1 | the phone's text body may exceed the sock's byte cap; the default cap is not named | to be named when the patch lands | open |
| G2 | the tree's copy needs a live actor that carries the role (their F43 for a box-wide sock); a laptop with no clone live has none | to be named when the patch lands | open |
| G3 | a keep whose far half lives on another box (an ssh line), and whether it counts as a keep | the exchange is the keep; the grove half dies with the line | open (Q1) |
| G4 | the retry rides the next event set into the copy; an exchange that sets one text and goes quiet leaves a failed run owed | to be named when the patch lands | open |
| G5 | the `refused` reply and the sender's own settle: whether a refusal is a terminal answer for a cross-box feeder | the exchange acks a refusal, and the sender's copy settles REFUSED | open |

## .for the crew

when your tree ships, the seam `setPhoneSpoolEntryIntoInbox` calls only the verb in the brief, so no caller changes. a gap above that you settle differently from the patch is the one to read first.
