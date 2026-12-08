# F13 — the budget-kill and empty-stdin edges are proven at their own grain

## .the fork

the 5.3 snapshot-coverage reviewer (r10, round i004) noted two edges with no acceptance journey:

- a real `exit 124` budget kill through the dispatcher
- an empty or non-JSON stdin through the dispatcher

the fork: stage each through `hooks.dispatch.sh` at 30s, or keep each at the grain that owns it.

## .taken, why

keep each at its grain.

- **`exit 124`**: the 20s roster deadline (F3) exists so the hook never reaches the 30s kill. a
  journey that forces the kill must defeat that deadline, which tests a stop the design rules out,
  and costs 30s+ per run. `[case1][t0]` proves the side that matters: the slow roster finishes under
  30s with no `124` on stderr
- **empty or non-JSON stdin**: the dispatcher pipes stdin through untouched, so the parse is the
  whole behavior. `getPhoneStopPayloadFromStdin.test.ts` covers a silent pipe, a fault mid-read, a
  cut-off, and a drifted payload; each fault line is snapped. `[case8]` proves the dispatcher carries a malformed payload end to end

the reviewer marks both low risk and accepted at their grain.

round i005 (r10) raised two more of the same kind:

- **a multi-seat why-not through the dispatcher**: the dispatcher carries stderr bytes untouched,
  so the plural render is the render's to prove; `asPhoneSeatsUnsaidHeader` and
  `asPhoneTextsUnsaidAtStop` `[case4]` snap it. every acceptance snap already proves the dispatcher
  carries a why-not whole
- **`stop_hook_active` on the fault and drift paths**: the guard is one read, shared by every path,
  and the ledger keys each why-not once per session. `[case1][t0]` proves the guard through the
  dispatcher; the fault report's own repeat is proven at `setPhoneStopFaultReport.integration`.
  a drift payload has renamed keys, so `stop_hook_active` can not reach it by construction

## .rework

clean: one more acceptance case each, no code change.

## .confidence, why not higher

85%. a future dispatcher could alter stdin or its kill path; a journey would catch that first.

## .where

`blackbox/role=dispatcher/hook.phone.onStop.acceptance.test.ts` `[case1]`, `[case8]`;
`src/contract/cli/phone/getPhoneStopPayloadFromStdin.test.ts`.

## .verdict

unruled; awaits the approver at the PR.
