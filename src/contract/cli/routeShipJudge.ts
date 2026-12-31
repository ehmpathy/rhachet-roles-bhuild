import { ConstraintError } from 'helpful-errors';
import { z } from 'zod';

import { isAbsolute, join } from 'node:path';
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
  }),
  ordered: z.array(z.string()).default([]),
});

/**
 * .what = judge a ship stone: flagged? | pull-approved? | dispatched? | fellable?
 * .why = a guard refuses what is unsent or unnamed; the verdict prints `passed:` then `reason:`
 */
export const cliRouteShipJudge = async (): Promise<void> => {
  const { named } = getCliArgs({ schema: schemaOfArgs });
  if (
    !named.mechanism ||
    !(MECHANISMS as readonly string[]).includes(named.mechanism)
  )
    throw new ConstraintError('--mechanism must be one of the four judges', {
      mechanisms: MECHANISMS,
    });
  if (!named.route)
    throw new ConstraintError('--route is required', {
      hint: 'pass the route dir, as `--route $route` in a guard',
    });
  const repo = process.cwd();
  const route = isAbsolute(named.route) ? named.route : join(repo, named.route);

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
      reason: error.message,
      lines: fix ? ['', fix] : [],
    };
  }
  console.log(asShipVerdictOutput({ mechanism: named.mechanism, verdict }));
  process.exitCode = verdict.passed ? 0 : 2;
};
