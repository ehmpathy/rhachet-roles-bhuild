# F4 — a stale say still settles FAULTED; the story read is not extended to it

## .the fork

- **A** — leave `setPhoneTextFaultedIfSayStale` as is: every stale `say` claim settles FAULTED,
  a `released` one included
- **B** — before it settles, the reclaimer reads the receiver story too, windowed from the claim
  file's mtime (the instant the act was set to `say`)
- **C** — persist the say verdict into the claim file before the settle, so a reclaimer can split
  `released` from `absent`

## .taken — A, plus a dream for B

- the claim file carries `<pid> say` and naught else (`daoPhoneMailbox.setClaimAct`); the verdict
  is gone with the daemon
- the window is one status write after the say returns: sub-second, and only on a crash
- B touches three callers (daemon tick, stop hook, withdraw); the helper's context picks no clone
  sdk, so a story read lands a clone call on the stop hook's and withdraw's paths, each with its
  own latency contract. C still leaves the crash window before the verdict write
- the wish names a text the receiver answered after a live daemon's say; A leaves that fix whole

## .rework

clean: B is one more call of the same story read, behind one helper, once the stop hook's budget
is weighed.

## .confidence — 80%, why not higher

the frequency of a mid-settle daemon death is unmeasured; it rests on a window of one write.

## .where

`src/domain.operations/phone/text/setPhoneTextFaultedIfSayStale.ts`; dream
`.dream/v2026_11_29.feat.phone-stale-say-reads-story.md`
