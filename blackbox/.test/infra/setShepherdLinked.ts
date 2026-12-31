import { execFileSync } from 'child_process';

/**
 * .what = links the shepherd role into a consumer, as a human would
 * .why = the consumer template links the behaver and the decomposer, not the shepherd
 */
export const setShepherdLinked = (input: { repoDir: string }): void => {
  execFileSync(
    'npx',
    ['rhachet', 'roles', 'link', '--repo', 'bhuild', '--role', 'shepherd'],
    { cwd: input.repoDir, stdio: 'pipe' },
  );
};
