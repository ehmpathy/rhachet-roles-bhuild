import { given, then, when } from 'test-fns';

import { genKeyShaped } from '@src/.test/utils/genKeyShaped';

import { asPhoneTextSecretKind } from './asPhoneTextSecretKind';

// each credential below is a fake of the real shape, never a live value
const TEST_CASES = [
  {
    description: 'a slack bot token',
    what: `token: ${genKeyShaped({ kind: 'slack' })}`,
    expect: 'a slack token',
  },
  {
    description: 'a github token',
    what: 'GH=ghp_abcdefghijklmnopqrstuvwxyz0123',
    expect: 'a github token',
  },
  {
    description: 'an aws access key',
    what: `key ${genKeyShaped({ kind: 'aws' })} in the log`,
    expect: 'an aws access key',
  },
  {
    description: 'a private key header',
    what: genKeyShaped({ kind: 'privateKey' }),
    expect: 'a private key',
  },
  {
    description: 'a bearer header',
    what: 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    expect: 'a bearer token',
  },
  {
    description: 'an anthropic key',
    what: `ANTHROPIC_API_KEY=${genKeyShaped({ kind: 'anthropic' })}`,
    expect: 'an openai or anthropic key',
  },
  {
    description: 'an openai key',
    what: `use ${genKeyShaped({ kind: 'openai' })} for the call`,
    expect: 'an openai or anthropic key',
  },
  {
    description: 'a three-segment jwt',
    what: 'cookie eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiZXJ0In0.c2lnbmF0dXJlLWZha2U',
    expect: 'a jwt',
  },
  {
    description: 'near miss: an sk- span too short for a key',
    what: 'the sk-board rack is full',
    expect: null,
  },
  {
    description: 'near miss: a bare eyJ with no segments',
    what: 'the prefix eyJ marks base64 json',
    expect: null,
  },
  {
    description: 'near miss: a jwt with two segments, not three',
    what: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiZXJ0In0',
    expect: null,
  },
  {
    description: 'near miss: a slack prefix with too short a body',
    what: 'see xoxb-short',
    expect: null,
  },
  {
    description: 'near miss: an AKIA word too short for a key',
    what: 'AKIA1234 is not a key',
    expect: null,
  },
  {
    description: 'near miss: bearer with too short a span',
    what: 'the bearer of good news',
    expect: null,
  },
  {
    description: 'a 40-char git sha',
    what: 'merged 3f2a9c1b7e4d5f6a8b9c0d1e2f3a4b5c6d7e8f90',
    expect: null,
  },
  {
    description: 'a pr url',
    what: 'ready: https://github.com/sandpine/svc-lessons/pull/42',
    expect: null,
  },
  {
    description: 'a uuid',
    what: 're 7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
    expect: null,
  },
  {
    description: 'plain words',
    what: 'the book-a-lesson pr is ready for review',
    expect: null,
  },
];

describe('asPhoneTextSecretKind', () => {
  given('[case1] a text body', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('its credential kind is named, or null', () => {
          expect(asPhoneTextSecretKind({ what: thisCase.what })).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
