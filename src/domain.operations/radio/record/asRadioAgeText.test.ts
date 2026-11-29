import { given, then, when } from 'test-fns';

import { asRadioAgeText } from './asRadioAgeText';

const TEST_CASES: { description: string; sec: number; text: string }[] = [
  { description: 'zero reads 0m', sec: 0, text: '0m' },
  { description: 'a negative age floors to 0m', sec: -30, text: '0m' },
  { description: 'seconds under a minute read 0m', sec: 59, text: '0m' },
  { description: '31 minutes reads 31m', sec: 31 * 60 + 12, text: '31m' },
  {
    description: '59 minutes stays in minutes',
    sec: 59 * 60 + 59,
    text: '59m',
  },
  { description: 'one hour reads 1h00m', sec: 3600, text: '1h00m' },
  {
    description: '2h14m pads the minutes',
    sec: 2 * 3600 + 14 * 60,
    text: '2h14m',
  },
  {
    description: 'a day reads in hours',
    sec: 25 * 3600 + 5 * 60,
    text: '25h05m',
  },
];

describe('asRadioAgeText', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the age is read as text', () => {
        then(`reads ${thisCase.text}`, () => {
          expect(asRadioAgeText({ age: { seconds: thisCase.sec } })).toEqual(
            thisCase.text,
          );
        });
      });
    }),
  );
});
