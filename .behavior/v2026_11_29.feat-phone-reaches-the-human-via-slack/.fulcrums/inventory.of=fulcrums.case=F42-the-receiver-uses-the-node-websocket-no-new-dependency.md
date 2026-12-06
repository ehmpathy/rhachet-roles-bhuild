# fulcrum F42 · the receiver uses node's websocket, no new dependency

## .the fork

socket mode needs a websocket client. the package's engines admit node 18; node 22 ships a global
`WebSocket`, and every grove runs node 22.

- (a) the global `WebSocket`; where it is absent, the receiver refuses loud with the node to install
- (b) add `ws` (pinned) as a dependency, so node 18 to 21 can receive too
- (c) add `@slack/socket-mode`, slack's own client

## .taken

(a). the receiver runs only in the grove daemon, and groves run node 22. no new dependency rides
into every consumer of the package for one leg. (c) pulls slack's web client and its tree.

## .rework

clean. swap the one constructor for `ws`'s; its api is the same shape.

## .confidence

80%. a consumer on node 18 to 21 can send, but not receive, until (b).

## .where

- `src/access/sdks/` (the socket mode boundary)

## .verdict

open, for the commander.
