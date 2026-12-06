import { given, then, when } from 'test-fns';

import type { SdkSlackChannel } from '@src/access/sdks/sdkSlack';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { asPhoneSlackLookupEntryOfChannel } from './asPhoneSlackLookupEntryOfChannel';

const RELEASES: SdkSlackChannel = {
  id: 'C0FAKERELS1',
  name: 'releases',
  topic: 'ship notes',
  purpose: 'where each release is announced',
  numMembers: 12,
  isMember: true,
};

const TEST_CASES: {
  description: string;
  given: { channel: SdkSlackChannel };
  expect: { entry: PhoneLookupEntry };
}[] = [
  {
    description: '[case1] a channel the app is in, with a topic',
    given: { channel: RELEASES },
    expect: {
      entry: {
        name: 'releases',
        title: 'ship notes',
        id: 'C0FAKERELS1',
        facts: ['12 members', 'app is in it'],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/channel=releases',
      },
    },
  },
  {
    description: '[case2] no topic: the purpose is the title',
    given: { channel: { ...RELEASES, topic: '' } },
    expect: {
      entry: {
        name: 'releases',
        title: 'where each release is announced',
        id: 'C0FAKERELS1',
        facts: ['12 members', 'app is in it'],
        isInviteOwed: false,
        address: 'phone://slack=sandpine/channel=releases',
      },
    },
  },
  {
    description:
      '[case3] no topic, no purpose, no count, and the app is not in it',
    given: {
      channel: {
        ...RELEASES,
        topic: '',
        purpose: '',
        numMembers: null,
        isMember: false,
      },
    },
    expect: {
      entry: {
        name: 'releases',
        title: null,
        id: 'C0FAKERELS1',
        facts: ['app is not in it: invite it before a send'],
        isInviteOwed: true,
        address: 'phone://slack=sandpine/channel=releases',
      },
    },
  },
  {
    description:
      '[case4] a name that is no plain address name gives a null address',
    given: { channel: { ...RELEASES, name: 'Releases!' } },
    expect: {
      entry: {
        name: 'Releases!',
        title: 'ship notes',
        id: 'C0FAKERELS1',
        facts: ['12 members', 'app is in it'],
        isInviteOwed: false,
        address: null,
      },
    },
  },
];

describe('asPhoneSlackLookupEntryOfChannel', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the channel is cast', () => {
        then('the line names it as the lookup shows it', () => {
          expect(
            asPhoneSlackLookupEntryOfChannel({
              workspace: 'sandpine',
              channel: thisCase.given.channel,
            }),
          ).toEqual(thisCase.expect.entry);
        });
      });
    }),
  );
});
