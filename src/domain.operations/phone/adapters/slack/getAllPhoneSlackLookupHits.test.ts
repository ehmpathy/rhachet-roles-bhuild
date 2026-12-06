import { given, then, when } from 'test-fns';

import type { PhoneLookupEntry } from '../PhoneAdapter';
import { getAllPhoneSlackLookupHits } from './getAllPhoneSlackLookupHits';

const asEntry = (input: {
  name: string;
  title: string | null;
  facts: string[];
}): PhoneLookupEntry => ({
  name: input.name,
  title: input.title,
  id: `C0FAKE${input.name.toUpperCase()}`,
  facts: input.facts,
  isInviteOwed: false,
  address: null,
});

const RELEASES = asEntry({
  name: 'releases',
  title: 'ship notes',
  facts: ['app is in it'],
});
const LESSONS = asEntry({
  name: 'lessons',
  title: null,
  facts: ['app is not in it: invite it before a send'],
});
const TIDEPOOL = asEntry({ name: 'tidepool', title: 'swell talk', facts: [] });

const TEST_CASES: {
  description: string;
  given: { entries: PhoneLookupEntry[]; search: string | null };
  expect: { names: string[] };
}[] = [
  {
    description: '[case1] a null search keeps all, a to z',
    given: { entries: [TIDEPOOL, RELEASES, LESSONS], search: null },
    expect: { names: ['lessons', 'releases', 'tidepool'] },
  },
  {
    description: '[case2] a search on a title',
    given: { entries: [TIDEPOOL, RELEASES, LESSONS], search: 'ship' },
    expect: { names: ['releases'] },
  },
  {
    description: '[case3] a search on a fact',
    given: { entries: [TIDEPOOL, RELEASES, LESSONS], search: 'invite' },
    expect: { names: ['lessons'] },
  },
  {
    description: '[case4] a search that hits none',
    given: { entries: [TIDEPOOL, RELEASES, LESSONS], search: 'reef' },
    expect: { names: [] },
  },
];

describe('getAllPhoneSlackLookupHits', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the entries are searched', () => {
        then('the hits come back by name, a to z', () => {
          const hits = getAllPhoneSlackLookupHits(thisCase.given);
          expect(Array.from(hits, (one) => one.name)).toEqual(
            thisCase.expect.names,
          );
        });
      });
    }),
  );
});
