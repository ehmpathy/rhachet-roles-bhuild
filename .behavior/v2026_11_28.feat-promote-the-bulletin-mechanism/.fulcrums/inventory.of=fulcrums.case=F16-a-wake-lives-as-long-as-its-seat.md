# F16: a wake waits as long as its seat does; the moot read and the read line settle the rest

## .the fork

a wake can outlive the reason for it: its post is retired by `del` or its ttl, or its seat sits DEAF for days. what retires the wake?

- A. naught retires it early. it waits while the seat is DEAF; once said, the seat's onTalk shows every unseen post at once, so each wake after the first settles moot. a wake for a retired post costs one turn, and its line names the read that proves the post retired
- B. `bulletin del` and the ttl retire every queued wake of the post; a wake gets its own expiry for a DEAF seat

## .taken: A

- **a burst is one turn.** a DEAF seat that comes back live is said its first wake; that prompt's onTalk marks every post it shows as seen, so the wakes behind it settle moot, unsaid (`setPhoneWakeDelivery` moot case, `setBulletinWakes [case1]`, vision w3)
- **a retired post costs one named read.** the wake line says `if not, read it with \`rhx bulletin get\` (absent there = retired)`, so the seat learns the post is gone in one read, never a guess
- **B crosses the bash/ts seam twice.** `del` and the ttl check live in the bash skill (F2); each would have to call into the phone's inbox to find and settle wakes, and the ttl has no tick of its own to fire on

## .rework

clean: B adds one cli call in `__bulletin_del` and a board read in `isPhoneWakeMoot`; no record shape changes.

## .confidence: 75%

low by 25: a retired post still costs a woken seat one turn. a cheap B (a board read in the moot check) would spare it; it needs the board path in the phone domain, which F15 keeps out.

## .verdict

the driver's call; disputed on review (i004: r11.blocker.2, r11.nitpick.2).

## .where

`src/domain.operations/phone/wake/setPhoneWakeDelivery.ts`, `asPhoneWakeSaid.ts`.
