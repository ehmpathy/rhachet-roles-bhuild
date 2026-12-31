#!/usr/bin/env bash
######################################################################
# .deprecated = use `rhx decomposition.init --via shepherd`: it cuts a wish
#               into tasks, one benefit and one release each, where this
#               skill cuts by context size alone
#
# .what = decompose a behavior into focused sub-behaviors
#
# .why  = enables large behaviors to be split into independent,
#         focused sub-behaviors that fit within context window limits
#         and respect bounded context boundaries
#
# usage:
#   decompose.behavior.sh --of <behavior-name> --mode plan [--dir <path>]
#   decompose.behavior.sh --of <behavior-name> --mode apply --plan <plan-file> [--dir <path>]
#
# guarantee:
#   - fail-fast if behavior not found or ambiguous
#   - fail-fast if behavior has no criteria
#   - fail-fast if --mode apply without --plan
#   - fail-fast if behavior already decomposed (z.decomposed.md present)
#   - idempotent: safe to rerun
######################################################################

set -euo pipefail

echo "🌙 decompose.behavior is deprecated; use: rhx decomposition.init --via shepherd --name <name>" >&2

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.decomposeBehavior())" -- "$@"
