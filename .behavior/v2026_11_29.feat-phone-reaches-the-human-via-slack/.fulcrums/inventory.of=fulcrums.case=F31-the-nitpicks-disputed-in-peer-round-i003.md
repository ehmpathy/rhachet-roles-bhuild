# fulcrum F31 · the nitpicks disputed in peer round i003

## .the fork

round i003 raised seventeen nitpicks on the execution stone. ten are fixed. seven are disputed,
each below with its reason.

## .taken

### r5 nitpick.2 · contacts calls auth's keyrack command formatters

`asPhoneKeyrackSetCommand` and `asPhoneKeyrackDelCommand` are exported transformers: a declared
promise of auth, with their own unit tests, not its internals. contacts composes them the way text
composes `genPhoneAuthKey`. a contact's id is a keyrack key on a contact reach, the same concept as
a workspace's token on a root reach, so one formatter keeps both spelled one way. an
`auth/setPhoneContactKey` wrapper would add a layer that forwards three fields and adds no rule.

### r5 nitpick.3 · the secret gate's patterns live in text

the gate is the phone's egress guard: it refuses a text whose body carries a credential, before
the text leaves the seat. its one caller is the send. `.husky/check.secrets.sh` is a shell gate at
commit time and can not import a typescript list, so a shared list would need a second format. a
move to `src/infra/` changes the folder, not the dependency.

### r5 nitpick.4 · the composition root names `PHONE_SLACK_LIMITS`

`getPhoneContextFromEnv` is the one place each outside dependency is built and injected. a call
timeout is a domain bound of the slack adapter; the composition root injects it into the sdk. that
is dependency injection in the direction `rule.require.dependency-injection` asks for. a default
inside the sdk would hide the bound in the access layer, where the domain can not see it.

### r8 nitpick.2 · `phone.auth get` reports `absent | set`, never `locked` or `proven`

keyrack relocks on a schedule, so `locked` would show on most reads, and every send already unlocks
on its own (`genPhoneAuthKey`): a locked key is a pause the seat never acts on. `proven` would make
a read call slack each time. so `get` reads, unlocks once if it must, and reports where each key
sits; `gen` and `set` are the verbs that prove. the vision's `get` entry names four marks; this
build ships two. open for the commander: keep two, or add a no-unlock probe for `locked`.

### r8 nitpick.3 · an inbound reply is admitted by its thread, with no contact check

the slack adapter ships `receive: null`: the reply leg is deferred by the wish, and caught as a
dream (`dreams/v2026_11_29.feat.phone-human-reply-via-slack.md`). the host and its one entry point
for an inbound text ship so that leg plugs in, tested by a fake adapter. who may reply in a channel
thread is a rule of the reply leg, decided with it, and recorded in that dream.

### r8 nitpick.5 · the slack token is read per send, not once per process

the emitter runs in the sender's process, which makes one send and exits, so per send and per
process are the same read. the grove daemon keeps no slack secret, since `receive` is null. a cache
would keep a token in memory past its one use. the vision's per-process rule binds the receiver,
which the reply dream carries.

### r9 nitpick.1 · no acceptance journey for `phone.auth del`

as F30: caught as `.dream/v2026_11_30.test.phone-auth-del-acceptance-journey.md`. the del render is
snapped at the unit grain, its behavior at the operation grain, and the receiver drop now at the
daemon grain (`genPhoneDaemonReceiver.integration`).

## .rework

clean. each is a small change in one or two files, or one new acceptance case.

## .confidence

75%. lowest on r8 nitpick.2, where the vision entry and the build differ.

## .where

- `src/domain.operations/phone/contacts/setPhoneContactOfAdapter.ts`
- `src/domain.operations/phone/text/asPhoneTextSecretKind.ts`
- `src/contract/cli/phone/getPhoneContextFromEnv.ts`
- `src/domain.operations/phone/auth/getAllPhoneAuthKeys.ts`
- `src/domain.operations/phone/daemon/setPhoneTextFromInbound.ts`
- `src/domain.operations/phone/adapters/slack/setPhoneSlackPost.ts`

## .verdict

open, for the commander.
