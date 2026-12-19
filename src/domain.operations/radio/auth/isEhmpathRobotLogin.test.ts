import { isEhmpathRobotLogin } from './isEhmpathRobotLogin';

/**
 * .what = unit tests for isEhmpathRobotLogin
 * .why  = the gh-login bar decides whether the ambient spot may pay as the robot: a seaturtle bot
 *         or a listed robot user passes, whatever case gh prints; a human's login never does
 */
const TEST_CASES = [
  {
    description: 'the seaturtle app bot passes',
    given: { login: 'ehm-a-seaturtle[bot]' },
    expect: { output: true },
  },
  {
    description: 'a listed robot user passes: ehm-seaturtle',
    given: { login: 'ehm-seaturtle' },
    expect: { output: true },
  },
  {
    description: 'a login compares without case or outer whitespace',
    given: { login: '  EHM-Seaturtle\n' },
    expect: { output: true },
  },
  {
    description: 'a human login fails',
    given: { login: 'bert-surfs' },
    expect: { output: false },
  },
  {
    description: 'an app bot named like the seaturtle, but not it, fails',
    given: { login: 'ehm-b-seaturtle[bot]' },
    expect: { output: false },
  },
  {
    description: 'a user login that only holds a robot login fails',
    given: { login: 'ehm-seaturtle-impostor' },
    expect: { output: false },
  },
  {
    description: 'the robot user with a [bot] suffix is not the app, and fails',
    given: { login: 'ehm-seaturtle[bot]' },
    expect: { output: false },
  },
  {
    description: 'an empty login fails',
    given: { login: '' },
    expect: { output: false },
  },
];

describe('isEhmpathRobotLogin', () => {
  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      expect(isEhmpathRobotLogin(thisCase.given)).toEqual(
        thisCase.expect.output,
      );
    }),
  );
});
