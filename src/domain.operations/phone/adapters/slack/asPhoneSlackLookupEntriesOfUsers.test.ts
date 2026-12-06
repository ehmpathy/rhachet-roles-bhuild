import { given, then, when } from 'test-fns';

import type { SdkSlackUser } from '@src/access/sdks/sdkSlack';

import { asPhoneSlackLookupEntriesOfUsers } from './asPhoneSlackLookupEntriesOfUsers';

const MINA: SdkSlackUser = {
  id: 'U0FAKEMINA1',
  name: 'mina',
  realName: 'Mina Reef',
  displayName: '',
  isBot: false,
  isDeleted: false,
};

const BERT: SdkSlackUser = {
  id: 'U0FAKEBERT1',
  name: 'bert',
  realName: 'Bert Tide',
  displayName: 'bert of the dunes',
  isBot: false,
  isDeleted: false,
};

describe('asPhoneSlackLookupEntriesOfUsers', () => {
  given(
    '[case1] a roster of people, a bot, a deactivated member, and slackbot',
    () => {
      const users: SdkSlackUser[] = [
        MINA,
        { ...MINA, id: 'U0FAKEBOT01', name: 'coral-bot', isBot: true },
        { ...MINA, id: 'U0FAKEGONE1', name: 'driftwood', isDeleted: true },
        { ...MINA, id: 'USLACKBOT', name: 'slackbot' },
        BERT,
      ];

      when('[t0] the roster is cast onto lookup entries', () => {
        const entries = asPhoneSlackLookupEntriesOfUsers({
          workspace: 'sandpine',
          users,
        });

        then('only the people a seat may text remain, in roster order', () => {
          expect(Array.from(entries, (entry) => entry.id)).toEqual([
            'U0FAKEMINA1',
            'U0FAKEBERT1',
          ]);
        });

        then('each entry carries its address, title, and facts', () => {
          expect(entries).toEqual([
            {
              name: 'mina',
              title: 'Mina Reef',
              id: 'U0FAKEMINA1',
              facts: [],
              isInviteOwed: false,
              address: 'phone://slack=sandpine/member=mina',
            },
            {
              name: 'bert',
              title: 'Bert Tide',
              id: 'U0FAKEBERT1',
              facts: ['display name bert of the dunes'],
              isInviteOwed: false,
              address: 'phone://slack=sandpine/member=bert',
            },
          ]);
        });
      });
    },
  );

  given('[case2] an empty roster', () => {
    when('[t0] the roster is cast onto lookup entries', () => {
      then('no entry is produced', () => {
        expect(
          asPhoneSlackLookupEntriesOfUsers({
            workspace: 'sandpine',
            users: [],
          }),
        ).toEqual([]);
      });
    });
  });
});
