#!/usr/bin/env bash
######################################################################
# .what = judge a ship stone: refuse what is unsent or unnamed
#
# .why  = the shipgate must refuse a release or a pull that names naught of
#         the calls to check, that lacks an approval, that leaves a cascade
#         unsent, or that leaves a tree unfelled
#
# usage:
#   route.ship.judge.sh --mechanism flagged? --stone 6.preship --route $route
#   route.ship.judge.sh --mechanism pull-approved? --stone 7.3.release --route $route
#   route.ship.judge.sh --mechanism dispatched? --stone 7.3.release --route $route
#   route.ship.judge.sh --mechanism fellable? --stone 7.3.release --route $route
#
# guarantee:
#   - prints `passed: true|false` then `reason: ...` for the guard to read
#   - exit 0 = passed; exit 2 = refused (the caller fixes it)
#   - reads the bhrain of the repo of the route; a reader absent is a refusal
######################################################################
set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.routeShipJudge())" -- "$@"
