import { getError, given, then, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';

import { asPhoneTargetFromInput } from './asPhoneTargetFromInput';

const context = genPhoneContextOfAdaptersUnused();

const SELF = {
  grove: 'bert-laptop',
  tree: 'svc-lessons.beav.feat-book-a-lesson',
};

const TEST_CASES_ACCEPTED = [
  {
    description: 'a grove address keeps the extant cast',
    raw: 'phone://grove=bert-laptop/tree=notebook/clone=director',
    expect: { adapter: 'grove', canonical: null },
  },
  {
    description: 'the @: shorthand keeps the extant cast',
    raw: '@:foreman',
    expect: { adapter: 'grove', canonical: null },
  },
  {
    description: 'a slack member address routes to the slack adapter',
    raw: 'phone://slack=sandpine/member=bert',
    expect: {
      adapter: 'slack',
      canonical: 'phone://slack=sandpine/member=bert',
    },
  },
  {
    description: 'a slack channel address routes to the slack adapter',
    raw: 'phone://slack=sandpine/channel=releases',
    expect: {
      adapter: 'slack',
      canonical: 'phone://slack=sandpine/channel=releases',
    },
  },
];

const TEST_CASES_REFUSED = [
  {
    description: 'an unknown app is refused with the apps the phone reaches',
    raw: 'phone://twilio=sandpine/number=bert',
    expect: {
      contains: [
        'names an app the phone does not reach',
        'phone://grove=',
        'phone://slack=',
      ],
    },
  },
  {
    description:
      'a grove address with its keys out of order is refused by the grove cast, in order',
    raw: 'phone://tree=notebook/grove=bert-laptop/clone=director',
    expect: { contains: ['grove, tree, clone'] },
  },
  {
    description: 'a slack address with no member or channel is refused',
    raw: 'phone://slack=sandpine',
    expect: { contains: ['member=<name> or channel=<name>'] },
  },
  {
    description: 'a slack address with an unknown second key is refused',
    raw: 'phone://slack=sandpine/user=bert',
    expect: { contains: ['user= is not a slack key'] },
  },
  {
    description: 'an uppercase workspace is refused',
    raw: 'phone://slack=SandPine/member=bert',
    expect: { contains: ['is not a workspace name'] },
  },
  {
    description: 'a slack address with two names is refused',
    raw: 'phone://slack=sandpine/member=bert/channel=releases',
    expect: { contains: ['exactly one of'] },
  },
];

describe('asPhoneTargetFromInput', () => {
  given('[case1] an address the phone accepts', () => {
    TEST_CASES_ACCEPTED.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('it casts by its first key', () => {
          const target = asPhoneTargetFromInput(
            { raw: thisCase.raw, self: SELF },
            context,
          );
          const name =
            target.adapter === 'grove' ? 'grove' : target.adapter.name;
          expect(name).toEqual(thisCase.expect.adapter);
          if (target.adapter !== 'grove')
            expect(target.address.canonical).toEqual(thisCase.expect.canonical);
        });
      }),
    );
  });

  given('[case2] an address the phone refuses', () => {
    TEST_CASES_REFUSED.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('it refuses, and names the fix', async () => {
          const error = await getError(async () =>
            asPhoneTargetFromInput({ raw: thisCase.raw, self: SELF }, context),
          );
          thisCase.expect.contains.forEach((text) =>
            expect(error.message).toContain(text),
          );
        });
      }),
    );
  });
});
