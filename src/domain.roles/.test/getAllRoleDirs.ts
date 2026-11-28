import { readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * .what = the role dirs under a roles dir — each dir that holds a `get*Role.ts`
 * .why  = a clamp that grades every role must find each one on disk, so a new
 *         role is placed on purpose, never missed
 */
export const getAllRoleDirs = (input: { dir: string }): string[] =>
  readdirSync(input.dir)
    // a dot dir (`.test`, `.shared`) holds transformers for every role, never a role
    .filter((entry) => !entry.startsWith('.'))
    .filter((entry) => statSync(join(input.dir, entry)).isDirectory())
    .filter((entry) =>
      readdirSync(join(input.dir, entry)).some(
        (file) => file.startsWith('get') && file.endsWith('Role.ts'),
      ),
    )
    .sort();
