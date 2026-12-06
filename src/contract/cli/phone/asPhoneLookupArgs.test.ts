import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { asPhoneLookupArgs } from './asPhoneLookupArgs';

const REACH = 'phone://slack=sandpine';

const TEST_CASES: {
  description: string;
  given: Parameters<typeof asPhoneLookupArgs>[0];
  expect:
    | { lookup: ReturnType<typeof asPhoneLookupArgs> }
    | { refusal: string };
}[] = [
  {
    description:
      '[case1] none of the lookup flags, so the contacts read it was',
    given: {
      verb: 'get',
      members: undefined,
      channels: undefined,
      search: undefined,
      reach: undefined,
    },
    expect: { lookup: null },
  },
  {
    description: '[case2] a reach alone leaves the contacts read as is',
    given: {
      verb: 'get',
      members: undefined,
      channels: undefined,
      search: undefined,
      reach: REACH,
    },
    expect: { lookup: null },
  },
  {
    description: '[case3] members with a reach',
    given: {
      verb: 'get',
      members: true,
      channels: undefined,
      search: undefined,
      reach: REACH,
    },
    expect: { lookup: { kind: 'members', reach: REACH, search: null } },
  },
  {
    description: '[case4] channels with a reach and a search',
    given: {
      verb: 'get',
      members: undefined,
      channels: true,
      search: ' ship notes ',
      reach: REACH,
    },
    expect: {
      lookup: { kind: 'channels', reach: REACH, search: 'ship notes' },
    },
  },
  {
    description: '[case5] both members and channels',
    given: {
      verb: 'get',
      members: true,
      channels: true,
      search: undefined,
      reach: REACH,
    },
    expect: { refusal: '--members and --channels are exclusive' },
  },
  {
    description: '[case6] a search with neither list',
    given: {
      verb: 'get',
      members: undefined,
      channels: undefined,
      search: 'bert',
      reach: REACH,
    },
    expect: { refusal: '--search needs --members or --channels' },
  },
  {
    description: '[case7] a list with no reach',
    given: {
      verb: 'get',
      members: true,
      channels: undefined,
      search: undefined,
      reach: undefined,
    },
    expect: { refusal: 'phone.contacts get needs --reach' },
  },
  {
    description: '[case8] a search flag with no words',
    given: {
      verb: 'get',
      members: true,
      channels: undefined,
      search: true,
      reach: REACH,
    },
    expect: { refusal: '--search takes a value: one or more words' },
  },
  {
    description: '[case9] a lookup flag on set',
    given: {
      verb: 'set',
      members: true,
      channels: undefined,
      search: undefined,
      reach: REACH,
    },
    expect: { refusal: 'belong to phone.contacts get, not set' },
  },
];

describe('asPhoneLookupArgs', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the flags are cast', () => {
        if ('lookup' in thisCase.expect) {
          const { lookup } = thisCase.expect;
          then('it returns the lookup, or null', () => {
            expect(asPhoneLookupArgs(thisCase.given)).toEqual(lookup);
          });
          return;
        }
        const { refusal } = thisCase.expect;
        then('it refuses with the fix', async () => {
          const error = await getError(async () =>
            asPhoneLookupArgs(thisCase.given),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain(refusal);
        });
      });
    }),
  );
});
