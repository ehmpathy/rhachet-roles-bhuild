# F21 · the grove daemon hosts no receiver until one ships

- **fork**: build the receiver host in the grove daemon now, with no receiver to plug in · name the slot in the contract (`receive: null`), and build the host with the reply leg
- **taken (best guess)**: the slot only
- **why**: a host with no guest is code no test can fail
- **rework**: clean: the host adds a second registry beside the tree registry, and the loop gains one step per tick
- **confidence**: 80%
- **where**: blueprint `.the adapter contract`, `.the grove daemon`, pushback footnote
- **verdict**: overturned (S16). the host ships now. each adapter's `receive` is started, watched, and restarted by the grove daemon; a test adapter's receiver proves the host, so the host has a test that can fail. slack's own receiver (replies into a seat's inbox) stays the reply leg the wish defers
