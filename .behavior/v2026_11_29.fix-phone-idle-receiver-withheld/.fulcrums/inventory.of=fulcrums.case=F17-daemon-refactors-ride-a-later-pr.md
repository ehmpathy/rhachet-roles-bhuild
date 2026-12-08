# F17 — three daemon refactors ride a later pr, not this nano fix

- **fork:** (a) defer three refactors to a dream · (b) do them here, as r011 nitpicks 1, 3, 4 ask
- **the three:**
  - memoize the install read per tree per tick, beside the roster
  - extract one claim wrapper from `setPhoneTextBehindHead` and `setOnePhoneDelivery`
  - move `getOneInstall` out of `sdkRhachetClone` into its own communicator
  - (r011 i007) parse the withheld kind once into a closed `PhoneWithheldKind` (known kinds plus one `other` arm that keeps the raw text), and switch on it exhaustively in `asPhoneTextStallReason` and `getOnePhoneStallCause`
  - (r011 i007) export the reason labels (`suspect`, `check`, `cure`) once, for the writer `asPhoneTextStallReason` and the splitter `asPhoneTextStallReasonParts`, and test the splitter on the writer's own output with a peer reason that carries a label
  - (r011 i007) type `asPhoneTextStatusLabel` as `PhoneTextStatus | 'STALLED'`, make `asNext` exhaustive, and derive the notice's `is`/`was` from the label
  - (r011 i005) extract one `setPhoneTextWaited` that writes, logs, and tells at the stall edge, for `setOnePhoneDeliverySaid` and `setPhoneTextBehindHead`; then count `behind` lazily, at the edge alone, rather than per delivery
- **taken:** (a). each is a real improvement and none changes behavior. the install read fires only for a text past the bound with a dirty box, so its cost is one file stat per stalled head per tick. the claim wrapper and the communicator move each touch delivery code outside this fix, and the wish keeps this pr at nano scope, apart from #753 and #755
- **rework:** dirty for the claim wrapper (it reshapes `setOnePhoneDelivery`, which #753/#755 also edit), clean for the other two
- **confidence:** 80%
- **dream:** `.dream/v2026_12_07.refactor.phone-daemon-claim-wrapper-and-install-communicator.md`
- **where:** `src/domain.operations/phone/daemon/`, `src/access/sdks/sdkRhachetClone.ts`
- **verdict:** —
