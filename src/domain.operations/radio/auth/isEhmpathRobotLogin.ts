/**
 * .what = the github app bot logins of the seaturtle: the identity its installation token reports
 * .why = an app token's graphql viewer names the app bot, so a box whose gh session is the app
 *        holds an ehmpath token
 *
 * .note = matched exactly, never by pattern: anyone may register an app whose name holds
 *         "seaturtle", and a pattern would trust it
 * .note = copied from rhachet-roles-ehmpathy `skills/git.commit/keyrack.operations.sh`
 *         (SEATURTLE_APP_BOT_NAME); isEhmpathEmail.roster.integration.test.ts reads the installed
 *         bash file and turns red when the two drift, either way
 */
export const SEATURTLE_BOT_LOGINS = ['ehm-a-seaturtle[bot]'];

/**
 * .what = the explicit list of ehmpath robot user logins: github user accounts that robots own
 * .why = a clone box logs gh in as a robot's user account, not as the app; such a login holds an
 *        ehmpath token too, but only when it is named here
 *
 * .note = copied from rhachet-roles-ehmpathy `skills/git.commit/keyrack.operations.sh`
 *         (SEATURTLE_CLONE_LOGIN, every `*_LOGIN`); the same drift test holds the two in step.
 *         a new robot user account is added here and upstream, never inferred
 */
export const EHMPATH_ROBOT_USER_LOGINS = ['ehm-seaturtle'];

/**
 * .what = is this github login an ehmpath robot: a seaturtle bot, or a listed robot user
 * .why = the ambient spot sends under the box's stored gh login; only a robot's login holds an
 *        ehmpath token, whatever the box's git email claims. a human's login never counts
 *
 * .note = github logins compare without case; the read comes back raw, so outer whitespace goes
 */
export const isEhmpathRobotLogin = (input: { login: string }): boolean => {
  const login = input.login.trim().toLowerCase();
  if (SEATURTLE_BOT_LOGINS.includes(login)) return true;
  return EHMPATH_ROBOT_USER_LOGINS.includes(login);
};
