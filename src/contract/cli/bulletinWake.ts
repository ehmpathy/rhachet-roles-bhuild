/**
 * .what = cli entry point for the wake that `bulletin set` runs after its write
 * .why  = a seat parked at its prompt runs no hook, so it reads no post. this drops one wake into
 *         the phone inbox of each seat the tag reaches, in every worktree of this repo, and starts
 *         each tree's phone daemon, which says it once the seat is idle (F8)
 *
 * usage:
 *   bulletin.wake --slug <s> --said-at <timestamp> --author <who> --for <tag>
 *
 * guarantee:
 *   - prints one `woke:` line for the post, to stdout
 *   - a known fault (a roster that cannot be read, an inbox write, a daemon that does not start)
 *     is one stderr line per seat or tree; the exit is still 0, since the post has already landed
 *   - a fault of any other shape is a defect: it exits 1, and `bulletin set` names the wake that
 *     did not run
 */
import { z } from 'zod';

import { sdkGitWorktree } from '@src/access/sdks/sdkGitWorktree';
import { asBulletinWakeStdout } from '@src/domain.operations/bulletin/asBulletinWakeStdout';
import { genBulletinWakeDaemons } from '@src/domain.operations/bulletin/genBulletinWakeDaemons';
import { setBulletinWakes } from '@src/domain.operations/bulletin/setBulletinWakes';
import { genPhoneDaemon } from '@src/domain.operations/phone/daemon/genPhoneDaemon';
import { getCliArgs } from '@src/infra/cli';

import { getPhoneContextFromEnv } from './phone/getPhoneContextFromEnv';
import { getPhoneDaemonProgram } from './phone/getPhoneDaemonProgram';

const schemaOfArgs = z.object({
  named: z.object({
    slug: z.string(),
    'said-at': z.string(),
    author: z.string(),
    for: z.string(),

    // rhachet passthrough args (optional, ignored)
    repo: z.string().optional(),
    role: z.string().optional(),
    skill: z.string().optional(),
    s: z.string().optional(),
  }),
  ordered: z.array(z.string()).default([]),
});

export const cliBulletinWake = async (): Promise<void> => {
  const { named } = getCliArgs({ schema: schemaOfArgs });
  const context = getPhoneContextFromEnv({ env: process.env, roster: 'memo' });

  // drop the wakes, then start each tree's daemon to say them
  const { woken, treeDirsToWake, faults } = await setBulletinWakes(
    {
      tag: named.for,
      post: {
        slug: named.slug,
        saidAt: named['said-at'],
        author: named.author,
      },
    },
    { ...context, sdkGitWorktree },
  );
  const { faults: faultsOfDaemon } = await genBulletinWakeDaemons(
    { treeDirs: treeDirsToWake },
    {
      genPhoneDaemon: ({ treeDir }) =>
        genPhoneDaemon({ treeDir, spawn: getPhoneDaemonProgram() }),
    },
  );

  // say what was seen; a fault never fails the post
  const lines = asBulletinWakeStdout({
    woken,
    faults: [...faults, ...faultsOfDaemon],
  });
  console.log(lines.stdout);
  for (const line of lines.stderr) console.error(line);
};
