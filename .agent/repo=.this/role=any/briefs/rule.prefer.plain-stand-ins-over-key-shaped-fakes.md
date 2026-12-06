# rule.prefer.plain-stand-ins-over-key-shaped-fakes

## .what

a fake credential in a test is a plain string, unless the test proves a key shape is refused.

| the test | the fake |
|---|---|
| passes a token through and checks the same string came back | a plain stand-in: `fake-slack-bot-token-test` |
| proves a key-shaped body is refused | built at runtime: `genKeyShaped({ kind: 'slack' })` |

## .why

- `.husky/check.secrets.sh` halts any staged line of a key shape, and it is right to: it cannot
  tell a fake from a real key
- no code here checks a token's shape, so a key-shaped stand-in is habit, never need
- a shape built from parts at runtime keeps the refusal tests verbatim, with no key shape in source

## .not the cure

an allow mark on the line (`gitleaks:allow` style) is self-attested: a real key pasted beside it
passes too. the gate stays strict; the fake changes.

## .enforcement

- a key-shaped stand-in where a plain string would serve = nitpick
- an allow mark added to the secrets gate = blocker

## .see also

- `src/.test/utils/genKeyShaped.ts` — the runtime shapes
- `.dream/v2026_12_06.reseed.check-secrets-halt-names-the-test-fake-cure.md` — the upstream nudge
