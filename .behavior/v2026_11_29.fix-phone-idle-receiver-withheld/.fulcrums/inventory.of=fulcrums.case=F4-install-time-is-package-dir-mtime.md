# F4 — "the tree's rhachet installed at" = mtime of its resolved package dir

- **fork:** (a) compare the seat's `spawnedAt` (from `clone list --output json`) with the mtime of the receiver tree's resolved rhachet package dir · (b) ask rhachet for the host's build, which it does not report in 1.54.5 · (c) name no host age, only list the candidates
- **taken:** (a). it is the only signal on hand that parts a stale classifier from real text in the box. the reason calls it a **suspect**
- **the dir, never a file in it:** pnpm hardlinks each file from its global content cache, so a file's mtime is the cache copy's (first download, shared across trees), not this tree's install. the dir pnpm links in is made at install, so its mtime dates the install. the read is `realpath` of `node_modules/rhachet`, then the stat of that dir
- **why low:** a clean reinstall of the same version (a removed `node_modules`) remakes the dir, so a host with an identical build reads as stale. a false suspect costs one wrong line in the reason, never a wrong act, since the check (`clone get --what buffer`) comes before the cure. the honest fix is (b), caught as a `reseed` dream for rhachet
- **rework:** clean. one transformer; a swap to (b) is local once rhachet reports the build
- **confidence:** 65%
- **where:** a new `getOnePhoneSeatHostAge` beside `getOnePhoneDeliveryLookup.ts`
- **verdict:** —
