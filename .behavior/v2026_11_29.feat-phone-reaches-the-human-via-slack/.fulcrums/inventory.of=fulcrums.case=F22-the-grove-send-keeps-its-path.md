# F22 · the grove send keeps its own path; the grove entry serves the cast and the registry

- **fork**: route every send through `adapter.emit`, the grove too · keep the grove send on its extant path, with a grove entry in the registry for the cast, `phone.auth get`, and the name lookup
- **taken**: the extant path for the grove send. `setPhoneText` branches once at the cast; an adapter target goes to `setPhoneTextViaAdapter`
- **why**: the grove send carries groups, the contacts meter, and the daemon wake, which no app adapter has. a forced `emit` would either drop them or widen the contract for one adapter. the extant suite proves the grove bytes only while its path is unchanged
- **rework**: clean: the grove send moves behind `emit` later, once a second adapter needs groups
- **confidence**: 80%
- **where**: blueprint `.the adapter contract`, `.the send to an adapter`, pushback footnote
- **verdict**: open, for the commander's blueprint review
