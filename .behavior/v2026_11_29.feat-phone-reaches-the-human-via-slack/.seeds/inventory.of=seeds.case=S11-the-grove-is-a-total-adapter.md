# seed S11 · the-grove-is-a-total-adapter

## .said

> is a grove an adapter? just a special kind? or is the grove mechanism always used for phones regardless

> ok, so we should have an adapter for grove for the final outbound delivery too? where the groves outbox adapter = the daemon right?

> oh wiat. doesnt the adapter then have both parts? both the receiver and exmitter ?

> and the grove is a total adapter?

> yes, exactly. agreed; - Now: the bare form stays canonical, phone://grove=/tree=/clone= with no adapt=, so every stored address keeps its bytes. - Optionally: accept phone://adapt=grove/grove=/tree=/clone= as input and cast it to the bare form, so the frame reads uniformly. That's a clean addition, and it could ship now or later.

> its alaways a daemon receiver right? it just registers adapters based on the contacts, that it listens to?

> and the adapters themselves must implement their event trigger, whether they listen to events or mimic it via polls is their choice scoped withineach adatper?

> and should it be one daemon per machine which simpy registers the contacts it needs to track? and learns form the latest daemon efficiency concerns that had tasks dispatched against rhachet-roles-ehmpathy?

## .settled

- an adapter is a whole transport: an emitter (out) and a receiver (in)
- the base, used by every text, is the sender's `out` copy, the inbox, and the daemon that says each inbox entry; the daemon is core, not a grove part
- the grove is a total adapter: both halves exist, and both ends are the phone
- slack ships its emitter half now; its receiver is the later reply leg
- each adapter owns its inbound trigger; push or poll is its choice, scoped inside it. its receiver watches the contacts it is given
- the bare grove address stays canonical; `phone://adapt=grove/grove=/tree=/clone=` is accepted as input and cast to the bare form

## .landed

- this route: the vision's `.the adapter contract`; F6, F16, F17
