# F17: the wake delivery keeps its own say under claim, beside the text's

## .the fork

a wake and a text are each said under one claim, with the same never-say-twice rules. where does that code live?

- A. two deliveries, `setOnePhoneDelivery` (a text, in `setPhoneDeliveriesOfTree.ts`) and `setPhoneWakeDelivery` (a wake), each with its own claim, stale-say check, say, spawn-fault rollback, and settle; both settle a fault through the one allowlist `isPhoneDeliveryFault` (F13)
- B. one shared `setPhoneSayUnderClaim` core, with the gate before the say, the say text, and the settle sinks injected

## .taken: A

- **the two differ at every sink.** a text mirrors each settle onto its sender's `out` copy and sends a fail notice; a wake has no sender thread and no notice. a wake gates on the seat's roster status and its moot read; a text gates on its contact reach. B would inject four seams to share the ~30 lines between them
- **the shared rules are already one.** the fault allowlist (F13), the say outcome cast (`asPhoneSayOutcome`), and the reason cast (`asPhoneReasonOfError`) are one function each, called by both paths
- **the text path predates this pr and carries its own clamps.** a refactor of it rides a feature it does not serve

## .rework

clean: extract the core once a third say kind appears; both callers keep their contracts.

## .confidence: 75%

low by 25: two copies of the claim order can drift. each copy has its own clamps of the stale-say and spawn-fault rules (`setPhoneText [case8]`, `setPhoneWakeDelivery [case9]`, `[case11]`).

## .verdict

the driver's call; disputed on review (i006: r11.blocker.1).

## .where

`src/domain.operations/phone/wake/setPhoneWakeDelivery.ts`, `src/domain.operations/phone/daemon/setPhoneDeliveriesOfTree.ts`.
