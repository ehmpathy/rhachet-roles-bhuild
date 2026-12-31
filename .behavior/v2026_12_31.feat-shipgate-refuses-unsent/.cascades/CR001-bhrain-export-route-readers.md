---
from: self
repo: ehmpathy/rhachet-roles-bhrain
task: null
---
# export the route readers in `./sdk/route`

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

**where**: `rhachet-roles-bhrain` v0.46.0, `package.json` `exports` and `src/contract/sdk/route.ts`.

**why**: a peer role that gates a route (ehmpathy/rhachet-roles-bhuild#876) must read heads, cascades, and unsure disputes exactly as bhrain does. `asDocWithHead`, `getAllCascades`, and `getAllDisputesUnsure` are not exported, so the peer loads them by a dist path past `exports`, which breaks on any file move with no semver signal.

**why not here**: the export is bhrain's contract.

**the shape of the repair**: add to `src/contract/sdk/route.ts`:

```ts
export { asDocWithHead } from '../../domain.operations/route/asDocWithHead';
export { asCascadeKind } from '../../domain.operations/route/cascades/asCascadePathOfText';
export { getAllCascades } from '../../domain.operations/route/cascades/getAllCascades';
export { getAllDisputesUnsure } from '../../domain.operations/route/fulcrums/getAllDisputesUnsure';
```

and one new reader, `getAllCascadesOwed({ route })`: every cascade an answer on the ledger names, with the concern it is owed for. today a peer must compose `getStoneReviewAbsorptions` per stone and `getOneCascadeNamed` per answer, as `getOneConcessionRefusal` and `getOneDisputeRefusal` do, which reaches deep into bhrain's ledger.
