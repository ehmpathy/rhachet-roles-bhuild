# fulcrum F48 · a line that names its value needs no transformer

## .the fork

peer round i003 (mech-decode-friction) asked for an extracted transformer on five lines:

- n3 `const isIdCleared = proof.fate === 'REFUSED' && proof.isIdWrong;`
- n4 `if (!live?.isEnded) continue;`
- n6 `wait: input.wait ?? TAKEOVER_WAIT`
- n7 `const nowMs = (context.nowMs ?? Date.now)();`
- n8 `const log = context.log ?? (() => {});`

options:

- (a) leave each inline
- (b) extract five one-line transformers

## .taken

(a). each line already reads as prose at the call site. n3 is itself the named reader: the
local `isIdCleared` names the conjunction it contains. n4 skips a slot that has not ended. n6, n7,
and n8 fall back to a named constant or a named default, the plain idiom for an optional context
dependency. `rule.forbid.inline-decode-friction` lists field access and simple conditionals as
not decode friction, and a reader of these lines simulates no step. (b) adds five files and five
tests, and moves the default one hop away from the line that uses it.

## .rework

clean. each is a one-line extraction with no ripple.

## .confidence

75%. a commander who wants every `??` named would pick (b) for n6–n8.

## .where

- `src/domain.operations/phone/contacts/setPhoneContactOfAdapter.ts`
- `src/domain.operations/phone/daemon/setPhoneReceiversOfGrove.ts`
- `src/domain.operations/phone/daemon/setPhoneDaemonTakeover.ts`
- `src/domain.operations/phone/text/setPhoneTextViaAdapter.ts`
- `src/domain.operations/phone/auth/genPhoneAuth.ts`, `genPhoneContactKeys.ts`

## .verdict

open, for the commander.
