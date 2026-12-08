import { given, then, when } from 'test-fns';

import { asPhoneSeatsUnsaidHeader } from './asPhoneSeatsUnsaidHeader';

const TEST_CASES = [
  {
    description: 'one text at one seat, in the tree',
    given: { count: 1, countSeats: 1, isOrphan: false },
    expect: {
      title: '🦫📬 1 text waits in this tree, unsaid at your stop',
      label: 'seat with queued texts',
    },
  },
  {
    description: 'two texts at one seat, in the tree',
    given: { count: 2, countSeats: 1, isOrphan: false },
    expect: {
      title: '🦫📬 2 texts wait in this tree, unsaid at your stop',
      label: 'seat with queued texts',
    },
  },
  {
    description: 'three texts across two seats, in the tree',
    given: { count: 3, countSeats: 2, isOrphan: false },
    expect: {
      title: '🦫📬 3 texts wait in this tree, unsaid at your stop',
      label: 'seats with queued texts',
    },
  },
  {
    description: 'one seat no live clone owns',
    given: { count: 2, countSeats: 1, isOrphan: true },
    expect: {
      title:
        '🦫📬 2 texts wait at a seat no live clone owns, unsaid at your stop',
      label: 'seat with no live clone',
    },
  },
  {
    description: 'two seats no live clone owns',
    given: { count: 3, countSeats: 2, isOrphan: true },
    expect: {
      title:
        '🦫📬 3 texts wait at 2 seats no live clone owns, unsaid at your stop',
      label: 'seats with no live clone',
    },
  },
];

describe('asPhoneSeatsUnsaidHeader', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the header is rendered', () => {
        then('its title and label agree with the counts', () => {
          expect(asPhoneSeatsUnsaidHeader(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
