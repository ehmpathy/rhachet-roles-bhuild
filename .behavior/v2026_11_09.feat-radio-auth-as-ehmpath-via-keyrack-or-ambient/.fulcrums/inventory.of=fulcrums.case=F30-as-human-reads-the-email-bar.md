# F30 — `as-human` decides "the ambient is ehmpath" by the git email bar

- **fork**: `as-human` must refuse where the ambient is ehmpath (S2). the ambient carries two signals. (a) the git email, the identity bar every ambient spot already reads, with no network · (b) the gh login, read over graphql, refused when it is a robot login · (c) both
- **taken**: (a). "ambient" in this route is the box's git identity first (F2); the email read is local and already done for the default, so `as-human` gains no network call. a box whose email is ehmpath refuses `as-human` and is pointed at `as-ambient` or `as-ehmpath`
- **rework**: clean — one check in the `as-human` branch of `getGithubTokenByAuthArg`; to take (b) or (c), add the viewer-login read already built for the ambient spot
- **confidence**: 75%. low because a box with a human email and a robot gh login still passes `as-human` under (a); that box is a misconfiguration the email bar does not see
- **where**: `src/domain.operations/radio/auth/getGithubTokenByAuthArg.ts`; unit `getGithubTokenByAuthArg.ashuman.test.ts`
- **verdict**: —
