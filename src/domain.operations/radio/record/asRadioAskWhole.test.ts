import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { asRadioAskWhole } from './asRadioAskWhole';

const KEY = '7f3e9a02-4c1e-4b27-9d55-0a1b2c3d4e5f';

const CASES_WHOLE = [
  {
    description: '[case1] neither half: the ask is left as it was',
    given: { key: KEY, awaitingHuman: null, askRef: null },
    expect: { awaitingHuman: null, askRef: null },
  },
  {
    description: '[case2] both halves: the ask is cast whole',
    given: {
      key: KEY,
      awaitingHuman: 'commander',
      askRef: 'bulletin:grant-issues-write',
    },
    expect: {
      awaitingHuman: 'commander',
      askRef: 'bulletin:grant-issues-write',
    },
  },
];

const CASES_REFUSED = [
  {
    description: '[case3] a human with no ask',
    given: { key: KEY, awaitingHuman: 'commander', askRef: null },
    expect: {
      header: '--awaiting-human commander needs --ask <ref>',
      fix: `rhx radio.task.queue set --uuid ${KEY} --awaiting-human commander --ask <ref>`,
    },
  },
  {
    description: '[case4] an ask with no human',
    given: { key: KEY, awaitingHuman: null, askRef: 'bulletin:x' },
    expect: {
      header: '--ask bulletin:x needs --awaiting-human <who>',
      fix: `rhx radio.task.queue set --uuid ${KEY} --awaiting-human <who> --ask bulletin:x`,
    },
  },
  {
    description: '[case5] a blank human',
    given: { key: KEY, awaitingHuman: '  ', askRef: 'bulletin:x' },
    expect: {
      header: '--awaiting-human is empty',
      fix: `rhx radio.task.queue set --uuid ${KEY} --awaiting-human <who> --ask <ref>`,
    },
  },
  {
    description: '[case6] a blank ask',
    given: { key: KEY, awaitingHuman: 'commander', askRef: '' },
    expect: {
      header: '--ask is empty',
      fix: `rhx radio.task.queue set --uuid ${KEY} --awaiting-human <who> --ask <ref>`,
    },
  },
];

describe('asRadioAskWhole', () => {
  CASES_WHOLE.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the ask is cast', () => {
        then('it returns the pair as the amend sets it', () => {
          const pair = asRadioAskWhole(thisCase.given);
          expect(pair).toEqual(thisCase.expect);
          expect(pair).toMatchSnapshot();
        });
      });
    }),
  );

  CASES_REFUSED.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the ask is cast', () => {
        then('it is refused as a constraint that names the fix', async () => {
          const error = await getError(() => asRadioAskWhole(thisCase.given));
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain(thisCase.expect.header);
          expect(error.message).toContain(thisCase.expect.fix);
          expect(error.message).toMatchSnapshot();
        });
      });
    }),
  );
});
