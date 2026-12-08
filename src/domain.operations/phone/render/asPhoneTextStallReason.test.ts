import { given, then, when } from 'test-fns';

import type { PhoneStallCause } from '@src/domain.objects/phone/PhoneStallCause';

import { asPhoneTextStallReason } from './asPhoneTextStallReason';
import { asPhoneTextStallReasonParts } from './asPhoneTextStallReasonParts';

const SEAT = { clone: 'foreman', tree: 'svc-lessons.beav.feat-book-a-lesson' };

const TEST_CASES: {
  description: string;
  withheld: string;
  reasonOfWithheld: string;
  cause: PhoneStallCause | null;
  expect: { suspect: string | null; check: string; cure: string };
}[] = [
  {
    description: 'a dirty box on a stale host',
    withheld: 'input-region-dirty',
    reasonOfWithheld: 'peer input box reads as typed text',
    cause: { kind: 'stale', version: '1.54.2' },
    expect: {
      suspect: 'suspect: stale host bundle',
      check: '--what buffer',
      cure: 'cure: a ghost or an empty box',
    },
  },
  {
    description: 'a dirty box on a current host',
    withheld: 'input-region-dirty',
    reasonOfWithheld: 'peer input box reads as typed text',
    cause: { kind: 'current', version: '1.54.2' },
    expect: {
      suspect: 'suspect: text a human left in the box',
      check: 'twice a second apart',
      cure: "cure: a human's text → let it clear",
    },
  },
  {
    description: 'a dirty box whose host age was not read',
    withheld: 'input-region-dirty',
    reasonOfWithheld: 'peer input box reads as typed text',
    cause: { kind: 'unread', why: 'rhachet clone list failed' },
    expect: {
      suspect:
        "suspect: unread — rhachet clone list failed, so stale and current can not be told apart; read the seat's spawn time by hand: rhx clone list",
      check: '--what buffer',
      cure: 'cure: a ghost or an empty box',
    },
  },
  {
    description: 'a modal',
    withheld: 'modal-holds-focus',
    reasonOfWithheld: 'peer at a modal',
    cause: null,
    expect: {
      suspect: null,
      check: '--debug',
      cure: 'cure: an attended seat clears the modal',
    },
  },
  {
    description: 'a screen not at its prompt',
    withheld: 'focus-unrecognized',
    reasonOfWithheld:
      'peer not at its prompt (mid-turn, or an unrecognized screen)',
    cause: null,
    expect: {
      suspect: null,
      check: '--debug',
      cure: 'cure: a turn that never ends',
    },
  },
];

describe('asPhoneTextStallReason', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(
      `[case${index + 1}] a text stalled by ${thisCase.description}`,
      () => {
        when('[t0] its stall reason is built', () => {
          const reason = asPhoneTextStallReason({
            withheld: thisCase.withheld,
            reasonOfWithheld: thisCase.reasonOfWithheld,
            cause: thisCase.cause,
            seat: SEAT,
          });
          const parts = asPhoneTextStallReasonParts({ reason });

          then(
            'it leads with the bound and the withheld reason, and reads as snapped',
            () => {
              expect(parts[0]).toEqual(
                `withheld 10m+: ${thisCase.reasonOfWithheld}`,
              );
              expect(reason).toMatchSnapshot();
            },
          );

          then('it names the suspect only for a dirty box', () => {
            const suspect = parts.find((part) => part.startsWith('suspect: '));
            if (thisCase.expect.suspect === null)
              return expect(suspect).toBeUndefined();
            expect(suspect).toContain(thisCase.expect.suspect);
          });

          then('its check names the seat and its tree, before the cure', () => {
            const indexOfCheck = parts.findIndex((part) =>
              part.startsWith('check: '),
            );
            const indexOfCure = parts.findIndex((part) =>
              part.startsWith('cure: '),
            );
            expect(parts[indexOfCheck]).toContain('rhx clone get @:foreman');
            expect(parts[indexOfCheck]).toContain(thisCase.expect.check);
            expect(parts[indexOfCheck]).toContain(`in tree ${SEAT.tree}`);
            expect(parts[indexOfCure]).toContain(thisCase.expect.cure);
            expect(indexOfCheck).toBeLessThan(indexOfCure);
          });

          then(
            'its check ends with the command alone, so it copies whole',
            () => {
              const check = parts.find((part) => part.startsWith('check: '))!;
              expect(check).toMatch(
                / → rhx clone get @:foreman --(debug|what buffer)$/,
              );
            },
          );
        });
      },
    ),
  );
});
