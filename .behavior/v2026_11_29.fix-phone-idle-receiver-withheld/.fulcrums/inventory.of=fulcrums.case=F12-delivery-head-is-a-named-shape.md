# F12 — `PhoneDeliveryHead` stays a named, exported shape

- **fork:** (a) keep `export interface PhoneDeliveryHead` · (b) inline `{ alias; stalled }` at each site, as r007 nitpick.2 asks under `rule.forbid.io-as-domain-objects`
- **taken:** (a). the rule's exception covers a shape reused by 3+ procedures. this one is read by three: `setPhoneDeliveriesOfTree` (its per-pair lookup of heads), its `asHead` transformer (which builds one), and `setPhoneTextBehindHead` (which takes one). it names a domain fact, the head of a sender's queue to a seat as this tick left it, not the input bag of one procedure. it is a plain interface, not a domain object class
- **evidence:** 6 references across two files (`rhx grepsafe --pattern PhoneDeliveryHead --path src`)
- **rework:** clean. inline three type sites
- **confidence:** 75%
- **where:** `src/domain.operations/phone/daemon/setPhoneTextBehindHead.ts`
- **verdict:** —
