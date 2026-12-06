# seed S18 · replies-and-the-member-list-are-baseline

## .said

> hey so how is the app gonna get notified? no webhooks that it listens to? notified of responses

> it should allow us to list the users in slack when someone has contacts access to see who to contact. knawmean?

> yeah this seems like a baseline requirement; (on the socket mode receiver: the grove's phone daemon opens a websocket out to slack, so no part of the grove is exposed to the internet; slack pushes dm replies over that connection, and the daemon drops each one into the seat's inbox; it needs a second token, an xapp- app-level token in the keyrack, and the im:history scope plus a message.im subscription)

## .settled

- a human's slack reply reaches the seat whose text it answers, in this route; it is no longer a later leg
- the reply rides socket mode: the grove daemon dials out to slack, so a grove needs no public endpoint
- the app-level token (`xapp-…`) lives in the keyrack beside the bot token
- one who may manage contacts can list the workspace's members, to see whom to add
- overturns the wish's bound that a reply from slack may ship later

## .landed

- this route: the slack receiver, the member list, the manifest scopes, the guide
