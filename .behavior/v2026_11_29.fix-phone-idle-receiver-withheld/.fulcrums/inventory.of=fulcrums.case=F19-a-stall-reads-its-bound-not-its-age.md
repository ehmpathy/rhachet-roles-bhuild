# F19 — a stall reads its bound (`withheld 10m+`), not its age

- **fork:** (a) the reason reads `withheld 10m+`, written once at the stall edge · (b) the reason reads the live age (`withheld 6h`), as r010 i005 nitpick asks
- **taken:** (a)
  - the reason is stored on the record. a live age would change the record every tick, and each change is a write, a mirror to the sender, and a log line (`setPhoneTextWaitIfChanged` writes only a change, by design)
  - a read-time age needs `phone.text get` to read the receiver's clock, which sits on the receiver's tree and, for a cross-grove sender, on another grove
  - the sender's question is "will it land on its own?" — `10m+` answers it, and the check and cure are the same at 11 minutes or 6 hours
- **label:** `10m+` reads "withheld for at least the 10 min bound, counted from the first withheld say of this text". it never claims the wait was unbroken: a seat that went dead between withheld says still counts from the first (F15)
- **rework:** clean. a render-time age for a same-tree reader can be added in the get render alone
- **confidence:** 70%. the doubt: a human who reads the thread hours later wants the age to triage
- **dream:** `.dream/v2026_12_07.feature.phone-stall-age-in-get.md`
- **where:** `src/domain.operations/phone/render/asPhoneTextStallReason.ts`
- **verdict:** —
