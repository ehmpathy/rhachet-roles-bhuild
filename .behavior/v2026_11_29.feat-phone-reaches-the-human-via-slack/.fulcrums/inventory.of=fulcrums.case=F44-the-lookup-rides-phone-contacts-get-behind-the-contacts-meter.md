# fulcrum F44 · the lookup rides `phone.contacts get`, behind the contacts meter

## .the fork

one who adds a contact needs to see who and what is there. the lookup reads the workspace's
members (`users.list`) and channels (`conversations.list`) with the bot token.

- (a) `phone.contacts get --reach <ws> --members|--channels [--search <words>]`; a human, or a seat
  whose `phone.contacts.uses` meter is allowed; a seat under a blocked meter is refused
- (b) a new `phone.directory` skill
- (c) open to every seat, since it only reads

## .taken

(a). the lookup is the read half of `phone.contacts set`: it answers "whom can i add", so it sits
on the verb that adds, behind the meter that guards the add. a member list names people; (c) would
hand every seat the workspace's roster with no grant. the names print to the terminal only; no
list is written to disk.

## .rework

clean. move the flags to a new skill; the operation stays.

## .confidence

80%. a seat with a blocked meter can not look, even to ask a human whom to add.

## .where

- `src/contract/cli/phone/` (contacts get)
- `src/domain.operations/phone/contacts/`

## .verdict

open, for the commander.
