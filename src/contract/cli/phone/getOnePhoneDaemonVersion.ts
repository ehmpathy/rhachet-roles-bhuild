import { readFileSync } from 'fs';

/**
 * .what = the package version of this install, as the daemon names it in its lock
 * .why = the lock's version lets a newer release find an older grove daemon and take its place
 */
export const getOnePhoneDaemonVersion = (): string => {
  const json: unknown = JSON.parse(
    readFileSync(require.resolve('rhachet-roles-bhuild/package.json'), 'utf8'),
  );
  const version =
    typeof json === 'object' && json !== null && 'version' in json
      ? json.version
      : null;
  return typeof version === 'string' ? version : '0.0.0';
};
