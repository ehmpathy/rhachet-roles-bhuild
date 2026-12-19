import { given, when } from 'test-fns';

import { asBulletinWakeStdout } from './asBulletinWakeStdout';

const TEST_CASES = [
  {
    description: 'no seat reached, no fault',
    given: { woken: [], faults: [] },
  },
  {
    description: 'one seat woken',
    given: { woken: ['director in svc-lessons'], faults: [] },
  },
  {
    description: 'two seats woken, one tree whose roster could not be read',
    given: {
      woken: [
        'director in svc-lessons',
        'director in svc-lessons.beav.feat-book-a-lesson',
      ],
      faults: ['svc-lessons.beav.feat-coachbook: roster unreadable (EACCES)'],
    },
  },
  {
    description: 'no seat woken, since the one roster could not be read',
    given: {
      woken: [],
      faults: ['svc-lessons: roster unreadable (rhachet clone list failed)'],
    },
  },
  {
    description: 'one seat woken, whose tree daemon did not start',
    given: {
      woken: ['director in svc-lessons'],
      faults: ['the seats of svc-lessons: the phone daemon did not start'],
    },
  },
];

describe('asBulletinWakeStdout', () => {
  given('[case1] each case of the table', () => {
    when('[t0] the transformer runs on it', () => {
      test.each(TEST_CASES)('then: $description', (thisCase) => {
        const output = asBulletinWakeStdout(thisCase.given);
        expect(output.stdout).toContain(
          `woke: ${thisCase.given.woken.length} seat`,
        );
        expect(output.stdout).toContain('queued');
        expect(
          output.stdout.includes('a parked seat reads it at once'),
        ).toEqual(thisCase.given.woken.length > 0);
        expect(output.stderr.length).toEqual(thisCase.given.faults.length);
        expect(output).toMatchSnapshot();
      });
    });
  });
});
