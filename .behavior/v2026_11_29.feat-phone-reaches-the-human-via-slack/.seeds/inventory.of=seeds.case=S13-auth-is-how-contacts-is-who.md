# seed S13 · auth-is-how-contacts-is-who

## .said

> and whats the phone.auth skillset that will get|set|del the creds required per adapter?

> i.e., it should alteast check if the key isnt set into keyrack (and bonus points if it aliases the set into keyrack to make it max simple)

> yes; - Per adapter, per org → phone.auth. This covers whatever the supplier needs before any contact exists (slack: the app and its bot token). ; contacts = who it can talk to via auth; auth = how it auths with the adapters

> grove never needed auth, beause auth was implicit via its box

> ambient auth was sufficient for grove adapter. for slack, we need bot keys - and it needs to guide the setup too. knawmean?

> e.g., phone.auth gen -> generate auth -> guided setup

> and it should allow to choose whether we want to set that auth per env into the `--vault aws.param` or into `--vault os.secure`, knawmean? cause we probably want to set the phone one so the whole camp can use the same cred per org

## .settled

- `phone.auth gen` and `set` take `--vault aws.params` or `--vault os.secure`, so the whole camp can use one cred per org. (the default to `aws.params` is overturned by S14: the phone asks)

- a `phone.auth get | gen | set | del` skill, per adapter per org: how the phone authenticates with each adapter
- `gen` generates auth by a guided setup; `set` overwrites one key
- `phone.contacts`: who a seat may talk to, via that auth
- `get` checks each key the adapter needs in the keyrack; `set` aliases the keyrack set behind a hidden prompt, and guides the setup
- the grove adapter's auth is ambient: the grove's own access; no keys
- slack needs bot keys, and `phone.auth set` guides its setup

## .landed

- this route: case=1, the vision's surface and adapter contract; F13 overturned, F20
