import { ConstraintError } from 'helpful-errors';
import { z } from 'zod';

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { isAbsolute, join, normalize, sep } from 'node:path';
import {
  asShipVerdictOutput,
  type ShipVerdict,
} from '../../domain.operations/route/ship/asShipVerdictOutput';
import {
  getShipVerdict,
  type ShipMechanism,
} from '../../domain.operations/route/ship/getShipVerdict';
import { getCliArgs } from '../../infra/cli';

const MECHANISMS = [
  'flagged?',
  'pull-approved?',
  'dispatched?',
  'fellable?',
] as const;

const schemaOfArgs = z.object({
  named: z.object({
    mechanism: z.string().optional(),
    stone: z.string().optional(),
    route: z.string().optional(),
    repo: z.string().optional(),
    role: z.string().optional(),
    skill: z.string().optional(),
    s: z.string().optional(),
    help: z.boolean().optional(),
    h: z.boolean().optional(),
  }),
  ordered: z.array(z.string()).default([]),
});

export const HELP_TEXT: string = `
🌲 route.ship.judge --mechanism <flagged?|pull-approved?|dispatched?|fellable?> --route <route>

   ├─ what: judge a ship stone, and refuse what is unsent or unnamed
   ├─ use: a judges line of a guard
   │  └─ rhx route.ship.judge --mechanism 'flagged?' --stone $stone --route $route
   ├─ flags
   │  ├─ --mechanism   flagged? | pull-approved? | dispatched? | fellable?
   │  ├─ --route       the route dir, as $route in a guard
   │  ├─ --stone       the stone of the guard; taken so each judge line is the same, and not read
   │  └─ --help, -h    this text
   ├─ prints
   │  ├─ passed:       true or false
   │  └─ reason:       one line, which the guard reads
   └─ exit
      ├─ 0: a pass
      └─ 2: a refusal, or a constraint the caller fixes
`.trim();

/**
 * .what = the one line of a constraint that a verdict reads as its reason
 * .why = the message of a helpful error carries its class header and the json of its metadata; the
 *        guard reads `reason:` as one line, and the fix is printed apart, so only the first line
 *        of the message, without the class header, is the reason
 */
const asReasonOfConstraint = (input: { message: string }): string =>
  (input.message.split('\n')[0] ?? '').replace(/^✋ ConstraintError: /, '');

/**
 * .what = judge a ship stone: flagged? | pull-approved? | dispatched? | fellable?
 * .why = a guard refuses what is unsent or unnamed; the verdict prints `passed:` then `reason:`
 */
export const cliRouteShipJudge = async (): Promise<void> => {
  const { named } = getCliArgs({ schema: schemaOfArgs });
  if (named.help || named.h) {
    console.log(HELP_TEXT);
    return;
  }
  if (
    !named.mechanism ||
    !(MECHANISMS as readonly string[]).includes(named.mechanism)
  )
    throw new ConstraintError(
      `--mechanism must be one of: ${MECHANISMS.join(', ')}`,
    );
  if (!named.route)
    throw new ConstraintError(
      '--route is required. pass the route dir, as `--route $route` in a guard',
    );
  // the dir the judge runs from is the repo it judges: cwd is never overridden
  const repo = process.cwd();
  const inside = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
    cwd: repo,
  });
  if (inside.status !== 0)
    throw new ConstraintError(
      'route.ship.judge runs inside the git worktree of the route; run it from there',
    );

  // the route is a dir of this repo: an absent one would read as a route with naught owed
  const route = isAbsolute(named.route)
    ? normalize(named.route)
    : join(repo, named.route);
  if (route !== repo && !route.startsWith(`${repo}${sep}`))
    throw new ConstraintError(
      `--route must name a dir inside ${repo}; ${named.route} does not`,
    );
  if (!existsSync(route))
    throw new ConstraintError(
      `--route names a dir that is absent: ${named.route}. pass the route dir, as \`--route $route\` in a guard`,
    );

  let verdict: ShipVerdict;
  try {
    verdict = await getShipVerdict({
      mechanism: named.mechanism as ShipMechanism,
      route,
      repo,
    });
  } catch (error) {
    if (!(error instanceof ConstraintError)) throw error;
    // a refusal that names its fix prints the fix alone on its line
    const metadata = (error.metadata ?? {}) as Record<string, unknown>;
    const fix = [metadata.upgrade, metadata.fix].find(
      (value): value is string => typeof value === 'string',
    );
    verdict = {
      passed: false,
      reason: asReasonOfConstraint({ message: error.message }),
      lines: fix ? ['', fix] : [],
    };
  }
  console.log(asShipVerdictOutput({ mechanism: named.mechanism, verdict }));
  process.exitCode = verdict.passed ? 0 : 2;
};
