import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import { asRadioTaskRecordAge } from './asRadioTaskRecordAge';

const NOW = asIsoTimeStamp('2033-05-18T03:31:12.700Z');
const WRITTEN_AT = asIsoTimeStamp('2033-05-18T03:10:00.400Z');

const TEST_CASES: {
  description: string;
  heldAt: string | null;
  expected: ReturnType<typeof asRadioTaskRecordAge>;
}[] = [
  {
    description: 'a valid age file stamp is the source, in whole seconds',
    heldAt: '2033-05-18T03:00:00.900Z',
    expected: {
      since: asIsoTimeStamp('2033-05-18T03:00:00Z'),
      age: { seconds: 31 * 60 + 12 },
      ageBy: 'heldAt',
    },
  },
  {
    description: 'no age file falls back to the last write',
    heldAt: null,
    expected: {
      since: asIsoTimeStamp('2033-05-18T03:10:00Z'),
      age: { seconds: 21 * 60 + 12 },
      ageBy: 'file mtime',
    },
  },
  {
    description:
      'an age file stamp that is no instant falls back to the last write',
    heldAt: 'not a time',
    expected: {
      since: asIsoTimeStamp('2033-05-18T03:10:00Z'),
      age: { seconds: 21 * 60 + 12 },
      ageBy: 'file mtime',
    },
  },
  {
    description: 'a stamp after now (a skewed clock) reads as an age of zero',
    heldAt: '2033-05-18T04:00:00Z',
    expected: {
      since: asIsoTimeStamp('2033-05-18T04:00:00Z'),
      age: { seconds: 0 },
      ageBy: 'heldAt',
    },
  },
];

describe('asRadioTaskRecordAge', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the age is read', () => {
        then('the since, the age, and its source match', () => {
          expect(
            asRadioTaskRecordAge({
              heldAt: thisCase.heldAt,
              writtenAt: WRITTEN_AT,
              now: NOW,
            }),
          ).toEqual(thisCase.expected);
        });
      });
    }),
  );
});
