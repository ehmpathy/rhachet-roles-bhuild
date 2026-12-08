# F3 · the roster read gives up at ~20s inside the 30s hook

- **fork**: (a) raise the hook timeout past 90s · (b) a roster deadline under the hook budget, then a disk-only why-not
- **taken**: (b). a stop that waits 90s stalls the seat; and only (b) guarantees the hook speaks
  before the dispatcher's kill (`getDispatcherRole.ts:37` 30s vs `sdkRhachetClone.ts:134` 90s)
- **rework**: clean — a timeout passed to `getAllClones` from the stop path alone
- **confidence**: 90%
- **where**: `src/access/sdks/sdkRhachetClone.ts`, `src/contract/cli/phoneNotifications.ts`
