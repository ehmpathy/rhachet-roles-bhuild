import { toMilliseconds } from 'iso-time';

import { getPhoneStopBudget } from './getPhoneStopBudget';

describe('getPhoneStopBudget', () => {
  test('the roster deadline sits at least 10s inside the hook budget', () => {
    const budget = getPhoneStopBudget();
    const hookMs = toMilliseconds(budget.hookTimeout);
    const deadlineMs = toMilliseconds(budget.rosterDeadline);
    expect(hookMs - deadlineMs).toBeGreaterThanOrEqual(10_000);
  });

  test('the hook budget is the 30s the dispatcher role declares', () => {
    expect(getPhoneStopBudget().hookTimeout).toEqual('PT30S');
  });
});
