import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneSeatUnsaidLine } from './asPhoneSeatUnsaidLine';

const CACHE =
  '/git/svc-lessons/.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.text';

const genEntry = (input: {
  uuid: string;
  from: string;
}): PhoneMailboxEntry => ({
  path: `${CACHE}/clone=mechanic/text.${input.uuid.slice(0, 4)}.in.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=bert-laptop/tree=notebook/clone=${input.from}`,
    to: 'phone://grove=bert-laptop/tree=svc-lessons/clone=mechanic',
    what: 'is the swell report up?',
    status: 'QUEUED',
    reason: null,
  }),
});

const UNREADABLE = {
  path: `${CACHE}/clone=mechanic/text.0009.in.json`,
  reason: 'phone text record has an unknown shape',
  way: 'in' as const,
};

const FROM_DIRECTOR_A = genEntry({
  uuid: '7f3e0001-0000-4000-8000-000000000001',
  from: 'director',
});
const FROM_DIRECTOR_B = genEntry({
  uuid: '7f3e0002-0000-4000-8000-000000000001',
  from: 'director',
});
const FROM_FOREMAN = genEntry({
  uuid: '7f3e0003-0000-4000-8000-000000000001',
  from: 'foreman',
});

const TEST_CASES = [
  {
    description: 'texts only: the count, then each sender, most first',
    given: {
      seat: {
        clone: 'mechanic',
        entries: [FROM_FOREMAN, FROM_DIRECTOR_A, FROM_DIRECTOR_B],
        unreadable: [],
      },
    },
    expect: { line: 'mechanic: 3, from director (2), foreman (1)' },
  },
  {
    description: 'an unreadable record only: it is counted, never dropped',
    given: {
      seat: { clone: 'foreman', entries: [], unreadable: [UNREADABLE] },
    },
    expect: { line: 'foreman: 1 unreadable' },
  },
  {
    description: 'both: the texts, then the unreadable count',
    given: {
      seat: {
        clone: 'mechanic',
        entries: [FROM_DIRECTOR_A],
        unreadable: [UNREADABLE],
      },
    },
    expect: { line: 'mechanic: 1, from director (1); 1 unreadable' },
  },
];

describe('asPhoneSeatUnsaidLine', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the seat line is rendered', () => {
        then('it shows counts and senders, never the words', () => {
          const line = asPhoneSeatUnsaidLine(thisCase.given);
          expect(line).toEqual(thisCase.expect.line);
          expect(line).not.toContain('swell report');
        });
      });
    }),
  );
});
