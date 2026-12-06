import { asKeyrackUnlockCause } from './asKeyrackUnlockCause';

const TEST_CASES = [
  {
    description:
      'a shell fault with keyrack’s header, json, and argv yields the header’s words alone',
    given: {
      fault: [
        'Command failed: rhx keyrack unlock --owner ehmpath --env all --org @all --key PHONE_SLACK_BOT_TOKEN --reach phone://slack=sandpine',
        '',
        '💥 UnexpectedCodePathError: no identity could decrypt manifest; ensure ssh key is available or use --prikey flag',
        '',
        '{',
        '  "path": "/tmp/keyrack.host.ehmpath.age",',
        '  "owner": "ehmpath"',
        '}',
        '',
        '[args] keyrack,unlock,--owner,ehmpath',
        '',
      ].join('\n'),
    },
    expect: {
      output:
        'no identity could decrypt manifest; ensure ssh key is available or use --prikey flag',
    },
  },
  {
    description: 'a constraint header yields its words too',
    given: {
      fault:
        'Command failed: rhx keyrack unlock\n\n✋ ConstraintError: the vault is shut\n',
    },
    expect: { output: 'the vault is shut' },
  },
  {
    description:
      'a fault with no header yields its first line past the shell preamble',
    given: {
      fault:
        'Command failed: rhx keyrack unlock\nthe daemon refused the unlock\n',
    },
    expect: { output: 'the daemon refused the unlock' },
  },
  {
    description: 'a one-line fault is kept as it is',
    given: { fault: 'keyrack unlock: the vault is out of reach' },
    expect: { output: 'keyrack unlock: the vault is out of reach' },
  },
];

describe('asKeyrackUnlockCause', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asKeyrackUnlockCause(thisCase.given)).toEqual(
        thisCase.expect.output,
      );
    }),
  );
});
