import { getError, given, then, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';

import { asPhoneAuthReach } from './asPhoneAuthReach';

const context = genPhoneContextOfAdaptersUnused();

const TEST_CASES_VALID = [
  {
    description:
      'a slack workspace reach casts to the slack adapter and its root',
    raw: 'phone://slack=sandpine',
    expect: {
      adapter: 'slack',
      root: 'sandpine',
      reach: 'phone://slack=sandpine',
    },
  },
  {
    description: 'lead and trail space is trimmed',
    raw: '  phone://slack=sandpine  ',
    expect: {
      adapter: 'slack',
      root: 'sandpine',
      reach: 'phone://slack=sandpine',
    },
  },
];

const TEST_CASES_REFUSED = [
  {
    description:
      'a contact address is refused, with the command that sets a contact',
    raw: 'phone://slack=sandpine/member=bert',
    expect: {
      contains:
        'rhx phone.contacts set --address phone://slack=sandpine/member=bert',
    },
  },
  {
    description:
      'a slash at the end is refused with the charset, never as a contact',
    raw: 'phone://slack=sandpine/',
    expect: { contains: 'lowercase letters, digits, and dashes' },
  },
  {
    description: 'an uppercase root is refused, with the charset',
    raw: 'phone://slack=SandPine',
    expect: { contains: 'lowercase letters, digits, and dashes' },
  },
  {
    description: 'a reach with no root is refused, with an example',
    raw: 'phone://slack=',
    expect: { contains: '--reach phone://slack=sandpine' },
  },
  {
    description: 'an app no adapter knows is refused',
    raw: 'phone://teams=sandpine',
    expect: { contains: 'teams' },
  },
];

describe('asPhoneAuthReach', () => {
  TEST_CASES_VALID.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the reach is cast', () => {
        then('it names the adapter, the root, and the canonical reach', () => {
          const cast = asPhoneAuthReach({ raw: thisCase.raw }, context);
          expect({
            adapter: cast.adapter.name,
            root: cast.root,
            reach: cast.reach,
          }).toEqual(thisCase.expect);
        });
      });
    }),
  );

  TEST_CASES_REFUSED.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the reach is cast', () => {
        then('it refuses, and names the fix', async () => {
          const error = await getError(async () =>
            asPhoneAuthReach({ raw: thisCase.raw }, context),
          );
          expect(error.message).toContain(thisCase.expect.contains);
        });
      });
    }),
  );
});
