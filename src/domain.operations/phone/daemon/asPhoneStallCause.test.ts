import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import { asPhoneStallCause } from './asPhoneStallCause';

const INSTALL = {
  version: '1.54.2',
  installedAt: asIsoTimeStamp('2026-11-29T12:00:00.000Z'),
};

const TEST_CASES = [
  {
    description: 'the seat spawned before its tree rhachet → stale',
    given: {
      spawnedAt: asIsoTimeStamp('2026-11-28T12:00:00.000Z'),
      install: INSTALL,
    },
    expect: { kind: 'stale', version: '1.54.2' },
  },
  {
    description: 'the seat spawned after its tree rhachet → current',
    given: {
      spawnedAt: asIsoTimeStamp('2026-11-30T12:00:00.000Z'),
      install: INSTALL,
    },
    expect: { kind: 'current', version: '1.54.2' },
  },
  {
    description: 'the seat spawned the same instant as the install → current',
    given: { spawnedAt: INSTALL.installedAt, install: INSTALL },
    expect: { kind: 'current', version: '1.54.2' },
  },
  {
    description: 'no spawn instant → unread',
    given: { spawnedAt: null, install: INSTALL },
    expect: {
      kind: 'unread',
      why: 'the roster reports no spawn instant for the seat',
    },
  },
  {
    description: 'no rhachet in the seat tree → unread',
    given: {
      spawnedAt: asIsoTimeStamp('2026-11-28T12:00:00.000Z'),
      install: null,
    },
    expect: { kind: 'unread', why: 'the seat tree has no rhachet installed' },
  },
];

describe('asPhoneStallCause', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] a seat where ${thisCase.description}`, () => {
      when('[t0] the stall cause is read', () => {
        then('it names the cause the host age shows', () => {
          expect(asPhoneStallCause(thisCase.given)).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
