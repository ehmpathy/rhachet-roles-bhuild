import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { asPhoneSlackAddress } from './asPhoneSlackAddress';
import { PhoneSlackAddress } from './PhoneSlackAddress';

const TEST_CASES = [
  {
    description: 'a member of a workspace is accepted',
    given: {
      raw: 'phone://slack=sandpine/member=bert',
      root: 'sandpine',
      rest: [{ key: 'member', value: 'bert' }],
    },
    expect: { workspace: 'sandpine', kind: 'member', name: 'bert' },
  },
  {
    description: 'a channel of a workspace is accepted',
    given: {
      raw: 'phone://slack=driftwood/channel=tidepool',
      root: 'driftwood',
      rest: [{ key: 'channel', value: 'tidepool' }],
    },
    expect: { workspace: 'driftwood', kind: 'channel', name: 'tidepool' },
  },
  {
    description: 'a name with dot, underscore, and dash is accepted',
    given: {
      raw: 'phone://slack=sandpine/member=mina.reef_2-b',
      root: 'sandpine',
      rest: [{ key: 'member', value: 'mina.reef_2-b' }],
    },
    expect: { workspace: 'sandpine', kind: 'member', name: 'mina.reef_2-b' },
  },
];

const TEST_CASES_REFUSED = [
  {
    description: 'an uppercase workspace is refused',
    given: {
      raw: 'phone://slack=Sandpine/member=bert',
      root: 'Sandpine',
      rest: [{ key: 'member', value: 'bert' }],
    },
    expect: 'slack=Sandpine is not a workspace name',
  },
  {
    description: 'an empty workspace is refused, named as none',
    given: {
      raw: 'phone://slack=/member=bert',
      root: '',
      rest: [{ key: 'member', value: 'bert' }],
    },
    expect: 'slack=<none> is not a workspace name',
  },
  {
    description: 'a workspace with a dot is refused',
    given: {
      raw: 'phone://slack=sand.pine/member=bert',
      root: 'sand.pine',
      rest: [{ key: 'member', value: 'bert' }],
    },
    expect: 'slack=sand.pine is not a workspace name',
  },
  {
    description: 'a workspace with no further part is refused',
    given: { raw: 'phone://slack=sandpine', root: 'sandpine', rest: [] },
    expect: 'exactly one of member=<name> or channel=<name>',
  },
  {
    description: 'a workspace with two further parts is refused',
    given: {
      raw: 'phone://slack=sandpine/member=bert/channel=tidepool',
      root: 'sandpine',
      rest: [
        { key: 'member', value: 'bert' },
        { key: 'channel', value: 'tidepool' },
      ],
    },
    expect: 'exactly one of member=<name> or channel=<name>',
  },
  {
    description: 'a key that is not member or channel is refused',
    given: {
      raw: 'phone://slack=sandpine/team=reef',
      root: 'sandpine',
      rest: [{ key: 'team', value: 'reef' }],
    },
    expect: 'team= is not a slack key',
  },
  {
    description: 'an uppercase member name is refused',
    given: {
      raw: 'phone://slack=sandpine/member=Bert',
      root: 'sandpine',
      rest: [{ key: 'member', value: 'Bert' }],
    },
    expect: 'member=Bert is not one plain name',
  },
  {
    description: 'an empty channel name is refused, named as none',
    given: {
      raw: 'phone://slack=sandpine/channel=',
      root: 'sandpine',
      rest: [{ key: 'channel', value: '' }],
    },
    expect: 'channel=<none> is not one plain name',
  },
  {
    description: 'a name with a space is refused',
    given: {
      raw: 'phone://slack=sandpine/member=mina reef',
      root: 'sandpine',
      rest: [{ key: 'member', value: 'mina reef' }],
    },
    expect: 'member=mina reef is not one plain name',
  },
];

describe('asPhoneSlackAddress', () => {
  given('[case1] each well formed slack address', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the address is cast', () => {
          const address = asPhoneSlackAddress(thisCase.given);
          expect(address).toBeInstanceOf(PhoneSlackAddress);
          expect(address).toEqual(thisCase.expect);
        });
      }),
    );
  });

  given('[case2] each slack address that does not parse', () => {
    TEST_CASES_REFUSED.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then(
          'a constraint error names the fault and the accepted forms',
          () => {
            const error = getError(() => asPhoneSlackAddress(thisCase.given));
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain(
              `${thisCase.given.raw} is not a slack address`,
            );
            expect(error.message).toContain(thisCase.expect);
            expect(error.message).toContain(
              'phone://slack=<workspace>/member=<name>',
            );
            expect(error.message).toContain(
              'phone://slack=<workspace>/channel=<name>',
            );
          },
        );
      }),
    );
  });
});
