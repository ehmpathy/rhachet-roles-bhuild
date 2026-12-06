import { given, then, useThen, when } from 'test-fns';

import { asPhoneContactsSetOutput } from './asPhoneContactsSetOutput';

const MECHANIC =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';
const FOREMAN =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman';

const TEST_CASES: {
  description: string;
  given: Parameters<typeof asPhoneContactsSetOutput>[0];
  expect: { contains: string; label: string };
}[] = [
  {
    description: '[case1] a new contact is granted',
    given: {
      mode: 'grant',
      address: MECHANIC,
      contacts: [FOREMAN, MECHANIC],
      isChanged: true,
      checks: [],
      duplicates: 0,
    },
    expect: {
      contains: 'new friend in the pond',
      label: `granted: ${MECHANIC}`,
    },
  },
  {
    description: '[case2] a contact already held is granted again',
    given: {
      mode: 'grant',
      address: MECHANIC,
      contacts: [MECHANIC],
      isChanged: false,
      checks: [],
      duplicates: 0,
    },
    expect: {
      contains: 'no change, the pond already holds that',
      label: `already a contact: ${MECHANIC}`,
    },
  },
  {
    description: '[case3] a contact is revoked',
    given: {
      mode: 'revoke',
      address: MECHANIC,
      contacts: [FOREMAN],
      isChanged: true,
      checks: [],
      duplicates: 0,
    },
    expect: { contains: 'waved them off', label: `revoked: ${MECHANIC}` },
  },
  {
    description: '[case4] a contact not held is revoked',
    given: {
      mode: 'revoke',
      address: MECHANIC,
      contacts: [FOREMAN],
      isChanged: false,
      checks: [],
      duplicates: 0,
    },
    expect: {
      contains: 'no change, they were not in the pond',
      label: `not a contact: ${MECHANIC}`,
    },
  },
  {
    description: '[case5] a revoke names one peer twice',
    given: {
      mode: 'revoke',
      address: MECHANIC,
      contacts: [FOREMAN],
      isChanged: true,
      checks: [],
      duplicates: 1,
    },
    expect: {
      contains: '1 repeated --address dropped; each peer is one revoke',
      label: `revoked: ${MECHANIC}`,
    },
  },
  {
    description:
      '[case6] a slack contact is granted, with the checks it passed',
    given: {
      mode: 'grant',
      address: 'phone://slack=sandpine/member=bert',
      contacts: ['phone://slack=sandpine/member=bert'],
      isChanged: true,
      checks: [
        'slack auth for sandpine ✓',
        'the slack member id of bert ✓ in the keyrack, on os.secure',
        'a hello reached phone://slack=sandpine/member=bert ✓ look in slack',
      ],
      duplicates: 0,
    },
    expect: {
      contains:
        'a hello reached phone://slack=sandpine/member=bert ✓ look in slack',
      label: 'granted: phone://slack=sandpine/member=bert',
    },
  },
];

describe('asPhoneContactsSetOutput', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneContactsSetOutput(thisCase.given),
        }));

        then('it names what changed', () => {
          expect(rendered.output).toContain(thisCase.expect.contains);
        });

        then(
          'its label names the state, never an act that did not happen',
          () => {
            expect(rendered.output).toContain(thisCase.expect.label);
          },
        );

        then('it matches the snapshot', () => {
          expect(rendered.output).toMatchSnapshot();
        });
      });
    }),
  );
});
