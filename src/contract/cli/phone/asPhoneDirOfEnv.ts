import { ConstraintError } from 'helpful-errors';
import { isAbsolute } from 'path';

/**
 * .what = a dir the phone reads from its env: the value when absolute, null when unset or empty
 * .why = a relative dir resolves against whatever cwd the cli runs in, so a spool or a lock would
 *        land inside a worktree; it is refused at the boundary, with the var named
 */
export const asPhoneDirOfEnv = (input: {
  env: NodeJS.ProcessEnv;
  key: 'PHONE_SPOOL_DIR' | 'PHONE_EXCHANGE_DIR';
}): string | null => {
  const value = input.env[input.key];
  if (!value) return null;
  if (!isAbsolute(value))
    throw new ConstraintError(`${input.key} must be an absolute path`, {
      [input.key]: value,
      hint: `set ${input.key} to an absolute path, or unset it for the default`,
    });
  return value;
};
