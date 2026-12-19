import * as fs from 'fs';
import * as path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import { EHMPATH_NOREPLY_EMAILS, isEhmpathEmail } from './isEhmpathEmail';
import {
  EHMPATH_ROBOT_USER_LOGINS,
  isEhmpathRobotLogin,
  SEATURTLE_BOT_LOGINS,
} from './isEhmpathRobotLogin';

/**
 * .what = the path of the upstream seaturtle roster, in the installed dependency
 */
const ROSTER_PATH = path.join(
  __dirname,
  '../../../../node_modules/rhachet-roles-ehmpathy/dist/domain.roles/mechanic/skills/git.commit/keyrack.operations.sh',
);

/**
 * .what = the seaturtle email roster in the installed rhachet-roles-ehmpathy bash leaf
 * .why  = the roster has no ts export; its `SEATURTLE_*` assignments are plain
 *         `NAME="value"` lines, where a value may cite an earlier `${NAME}`
 */
const getUpstreamSeaturtleValues = (input: {
  file: string;
}): Record<string, string> => {
  // collect every SEATURTLE_* assignment, in file order
  const assignments = [
    ...input.file.matchAll(/^(SEATURTLE_[A-Z_]+)="([^"]*)"$/gm),
  ].map((match) => ({ name: match[1]!, value: match[2]! }));

  // expand each ${NAME} against the assignments declared before it
  return assignments.reduce<Record<string, string>>(
    (soFar, { name, value }) => ({
      ...soFar,
      [name]: value.replace(
        /\$\{([A-Z_]+)\}/g,
        (_, ref: string) => soFar[ref] ?? '',
      ),
    }),
    {},
  );
};

/**
 * .what = the roster's emails: the assignments whose name ends in _EMAIL
 */
const asUpstreamSeaturtleEmails = (input: {
  values: Record<string, string>;
}): string[] =>
  Object.entries(input.values)
    .filter(([name]) => name.endsWith('_EMAIL'))
    .map(([, value]) => value);

/**
 * .what = the roster's seaturtle bot logins: the app bot's name, which is the login its graphql
 *         viewer reports (the upstream checks the viewer against it)
 */
const asUpstreamSeaturtleBotLogins = (input: {
  values: Record<string, string>;
}): string[] =>
  Object.entries(input.values)
    .filter(([name]) => name === 'SEATURTLE_APP_BOT_NAME')
    .map(([, value]) => value);

/**
 * .what = the roster's robot user logins: every `*_LOGIN` (the clone's user account)
 */
const asUpstreamRobotUserLogins = (input: {
  values: Record<string, string>;
}): string[] =>
  Object.entries(input.values)
    .filter(([name]) => name.endsWith('_LOGIN'))
    .map(([, value]) => value);

/**
 * .what = drift test: the hand-kept seaturtle noreply roster vs the upstream bash leaf
 * .why  = a seaturtle identity added upstream and absent here would demote an ehmpath box to
 *         the human path (as-human, under the no---auth default); this turns red first
 *
 * .grain = INTEGRATION. reads the installed dependency's bash file; no network
 */
describe('isEhmpathEmail — the roster matches the upstream seaturtle roster', () => {
  given(
    '[case1] the installed rhachet-roles-ehmpathy keyrack.operations.sh',
    () => {
      const scene = useBeforeAll(async () => {
        const values = getUpstreamSeaturtleValues({
          file: fs.readFileSync(ROSTER_PATH, 'utf-8'),
        });
        return {
          emails: asUpstreamSeaturtleEmails({ values }),
          botLogins: asUpstreamSeaturtleBotLogins({ values }),
          robotUserLogins: asUpstreamRobotUserLogins({ values }),
        };
      });

      when('[t1] its robot logins are read', () => {
        then('it declares the app bot and at least ehm-seaturtle', () => {
          expect(scene.botLogins).toEqual(['ehm-a-seaturtle[bot]']);
          expect(scene.robotUserLogins).toContain('ehm-seaturtle');
        });

        then(
          'the local seaturtle bot list matches the upstream exactly',
          () => {
            expect([...SEATURTLE_BOT_LOGINS].sort()).toEqual(
              [...scene.botLogins].sort(),
            );
          },
        );

        then('the local robot user list matches the upstream exactly', () => {
          expect([...EHMPATH_ROBOT_USER_LOGINS].sort()).toEqual(
            [...scene.robotUserLogins].sort(),
          );
        });

        then('every upstream robot login passes the gh-login bar', () => {
          const loginsRejected = [
            ...scene.botLogins,
            ...scene.robotUserLogins,
          ].filter((login) => !isEhmpathRobotLogin({ login }));
          expect(loginsRejected).toEqual([]);
        });
      });

      when('[t0] its emails are read', () => {
        then('it declares at least the standard, bot, and clone emails', () => {
          expect(scene.emails.length).toBeGreaterThanOrEqual(3);
        });

        then(
          'every upstream seaturtle email passes as an ehmpath email',
          () => {
            const emailsRejected = scene.emails.filter(
              (email) => !isEhmpathEmail({ email }),
            );
            expect(emailsRejected).toEqual([]);
          },
        );

        then(
          'every local noreply email is one the upstream still declares',
          () => {
            const emailsStale = EHMPATH_NOREPLY_EMAILS.filter(
              (email) => !scene.emails.includes(email),
            );
            expect(emailsStale).toEqual([]);
          },
        );
      });
    },
  );
});
