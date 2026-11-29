import { readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * .what = whether a file name is a role getter (`get<Role>Role.ts`)
 */
const isRoleGetterFile = (input: { file: string }): boolean =>
  input.file.startsWith('get') && input.file.endsWith('Role.ts');

/**
 * .what = whether one entry of a roles dir is a role dir: a dir that holds a role getter
 */
const isRoleDir = (input: { dir: string; entry: string }): boolean => {
  // a dot dir (`.test`, `.shared`) holds transformers for every role, never a role
  if (input.entry.startsWith('.')) return false;

  // a role is a dir
  const path = join(input.dir, input.entry);
  if (!statSync(path).isDirectory()) return false;

  // a role dir holds its getter
  return readdirSync(path).some((file) => isRoleGetterFile({ file }));
};

/**
 * .what = the role dirs under a roles dir — each dir that holds a `get*Role.ts`
 * .why  = a clamp that grades every role must find each one on disk, so a new
 *         role is placed on purpose, never missed
 */
export const getAllRoleDirs = (input: { dir: string }): string[] =>
  readdirSync(input.dir)
    .filter((entry) => isRoleDir({ dir: input.dir, entry }))
    .sort();
