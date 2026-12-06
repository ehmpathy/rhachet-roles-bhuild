# F18 · each adapter owns its inbound trigger; an external app's receiver is always on, per org per grove

- **fork**: the tree daemon hosts every adapter's listener · one always-on receiver per adapter per org per grove, which wakes the tree daemons · a poll of the supplier's api from the core
- **taken**: the receiver per adapter per org, hosted in the one grove daemon (F19). it is started with the contacts to watch and hands the core each inbound text; push or poll is the adapter's choice, scoped inside it. the core lands each `in` copy by one operation, idempotent on the exid, then wakes the grove daemon as a sender does
- **why**: a supplier sends one event stream per app per org, not per contact; a listener per tree would open one socket per tree for one app
- **rework**: clean: no receiver ships in this route; the contract only names the half
- **confidence**: 80%. the host for the always-on receivers (its own daemon, or a duty of an extant grove process) is a blueprint call for the reply-leg ship
- **where**: the vision's `.the two directions`; the dream `v2026_11_29.feat.phone-human-reply-via-slack`
