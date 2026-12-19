# F15: the wake rides the phone as a text from `clone=bulletin`, its post in the words

## .the fork

a wake must tell itself apart from a peer's text in the inbox, and the phone must know how to deliver it. how?

- A. a text record from `clone=bulletin`, words `bulletin.wake|<slug>|<said-at>|<author>`; the phone owns the wake cast, the moot read, and the line it says
- B. a typed discriminant on `PhoneTextRecord` (a `kind: 'wake'` field), and a generic doorbell in the phone with an injected `isMoot` and `asSaid` from the bulletin domain

## .taken: A

- **the sender and the words must both match.** `asPhoneWakeOfRecord` reads a wake only when the sender is `clone=bulletin` AND the words carry the prefix. a spoof needs a clone whose slug is `bulletin` in the seat's own tree, which already reaches every seat of that tree by a plain text; the spoof buys it naught it lacks
- **B widens a shared contract.** `PhoneTextRecord` is the inbox file shape every daemon reads; a new field is a migration of every extant inbox, for one caller
- **the dependency runs one way, bulletin → phone.** an injected predicate needs the daemon, a long-lived process, to load the bulletin domain per tick; today the phone needs no bulletin import

## .rework

clean: the cast, the record, and the say are four small files under `phone/wake/`; a move to B touches them and `PhoneTextRecord`, no caller of the skill.

## .confidence: 80%

low by 20: a second doorbell kind (beyond the bulletin) would make B the better shape. one caller does not earn it yet.

## .verdict

the driver's call; disputed on review (i004: r11.blocker.4, r11.nitpick.1).

## .where

`src/domain.operations/phone/wake/asPhoneWakeRecord.ts`, `asPhoneWakeOfRecord.ts`.
