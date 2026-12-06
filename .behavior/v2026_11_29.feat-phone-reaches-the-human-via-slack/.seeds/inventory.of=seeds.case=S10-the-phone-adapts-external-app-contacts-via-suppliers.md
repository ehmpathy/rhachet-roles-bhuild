# seed S10 · the-phone-adapts-external-app-contacts-via-suppliers

## .said

> so the general concepts is that phones always work across groves. but sometimes, they also adapt so that cross grove access can also adapt folks that want to talk over external apps on their phones. knawmean? the base is that the phone still operates over groves for clones. but now it also supports adaptation of external application contacts

> so that contacts can be supplied from external interfaces

> and that means we should build this in a proper adapter/supplier architecture, right?

> so that way, if we want to phone over adapt=twilio we could too. right?

> yeah, or adapt=whatsapp

## .settled

- the phone's base is clones over groves; it stays as is
- an adapter lets a contact be someone on an external app; slack is the first
- contacts can be supplied from external interfaces, so each app is a supplier behind one adapter contract
- the core never names a supplier; a next one (twilio, whatsapp) is one adapter plus one registry entry, with no core edit

## .landed

- this route: the vision's `.the adapter contract`; F16, F17
