import { given, then, useThen, when } from 'test-fns';

import type { PhoneLookupEntry } from '../adapters/PhoneAdapter';
import { asPhoneContactsLookupOutput } from './asPhoneContactsLookupOutput';
import { genPhoneContactsLookupRefusal } from './genPhoneContactsLookupRefusal';

const REACH = 'phone://slack=sandpine';

const BERT: PhoneLookupEntry = {
  name: 'bert',
  title: 'Bert Rivers',
  id: 'U0FAKEBERT1',
  facts: [],
  isInviteOwed: false,
  address: 'phone://slack=sandpine/member=bert',
};
const MINA: PhoneLookupEntry = {
  name: 'mina',
  title: 'Mina Reef',
  id: 'U0FAKEMINA1',
  facts: ['display name Minnow'],
  isInviteOwed: false,
  address: 'phone://slack=sandpine/member=mina',
};
const RELEASES: PhoneLookupEntry = {
  name: 'releases',
  title: 'ship notes',
  id: 'C0FAKERELS1',
  facts: ['12 members', 'app is in it'],
  isInviteOwed: false,
  address: 'phone://slack=sandpine/channel=releases',
};
const LESSONS: PhoneLookupEntry = {
  name: 'lessons',
  title: null,
  id: 'C0FAKELSNS1',
  facts: ['4 members', 'app is not in it: invite it before a send'],
  isInviteOwed: true,
  address: 'phone://slack=sandpine/channel=lessons',
};

const TEST_CASES: {
  description: string;
  given: Parameters<typeof asPhoneContactsLookupOutput>[0];
  expect: { contains: string[] };
}[] = [
  {
    description: '[case1] a members list, with no search',
    given: {
      reach: REACH,
      search: null,
      result: { kind: 'members', total: 2, found: [BERT, MINA] },
    },
    expect: {
      contains: [
        'members: 2',
        '├─ bert · Bert Rivers · U0FAKEBERT1\n      │  └─ rhx phone.contacts set --address phone://slack=sandpine/member=bert --for @:<clone>',
        '└─ mina · Mina Reef · U0FAKEMINA1 · display name Minnow\n         └─ rhx phone.contacts set --address phone://slack=sandpine/member=mina --for @:<clone>',
      ],
    },
  },
  {
    description: '[case2] a members search that hits one of two',
    given: {
      reach: REACH,
      search: 'bert',
      result: { kind: 'members', total: 2, found: [BERT] },
    },
    expect: { contains: ["members: 1 of 2 match 'bert'"] },
  },
  {
    description: '[case3] a members search that misses',
    given: {
      reach: REACH,
      search: 'zed',
      result: { kind: 'members', total: 2, found: [] },
    },
    expect: {
      contains: [
        "members: 0 of 2 match 'zed'",
        "(none) no member matches 'zed'; 2 in the workspace, search other words",
      ],
    },
  },
  {
    description: '[case4] a channels list with one the app is not in',
    given: {
      reach: REACH,
      search: null,
      result: { kind: 'channels', total: 2, found: [LESSONS, RELEASES] },
    },
    expect: {
      contains: [
        '#lessons · C0FAKELSNS1 · 4 members · app is not in it: invite it before a send\n   │  │  └─ rhx phone.contacts set --address phone://slack=sandpine/channel=lessons',
        '#releases · ship notes · C0FAKERELS1 · 12 members · app is in it\n   │     └─ rhx phone.contacts set',
        '/invite @bhuild phone',
      ],
    },
  },
  {
    description: '[case5] a channels search on a topic',
    given: {
      reach: REACH,
      search: 'ship',
      result: { kind: 'channels', total: 2, found: [RELEASES] },
    },
    expect: { contains: ["channels: 1 of 2 match 'ship'"] },
  },
  {
    description: '[case6] a member whose handle has no plain address form',
    given: {
      reach: REACH,
      search: null,
      result: {
        kind: 'members',
        total: 1,
        found: [{ ...BERT, name: 'Bert!', address: null }],
      },
    },
    expect: { contains: ['no plain address form for this name'] },
  },
  {
    description:
      '[case7] a channels search that misses, which may be a private channel',
    given: {
      reach: REACH,
      search: 'surf-staff',
      result: { kind: 'channels', total: 2, found: [] },
    },
    expect: {
      contains: [
        "(none) no channel matches 'surf-staff'",
        'only public channels are listed: a private channel stays hidden here, and no reply reaches a seat from one',
      ],
    },
  },
];

describe('asPhoneContactsLookupOutput', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneContactsLookupOutput(thisCase.given),
        }));

        then('it names what was found, with the add command per line', () => {
          thisCase.expect.contains.forEach((text) =>
            expect(rendered.output).toContain(text),
          );
        });

        then('it matches the snapshot', () => {
          expect(rendered.output).toMatchSnapshot();
        });
      });
    }),
  );
});

describe('genPhoneContactsLookupRefusal', () => {
  given('[case1] a tree whose meter is unset', () => {
    when('[t0] the refusal is built', () => {
      const result = useThen('it builds', () => ({
        refusal: genPhoneContactsLookupRefusal({ meter: 'unset' }),
      }));

      then('it names the meter and the human command that lifts it', () => {
        expect(result.refusal.message).toContain(
          'phone.contacts.uses = blocked (default)',
        );
        expect(result.refusal.message).toContain(
          'rhx phone.contacts.uses allow',
        );
      });

      then('it matches the snapshot', () => {
        expect(result.refusal.message).toMatchSnapshot();
      });
    });
  });
});
