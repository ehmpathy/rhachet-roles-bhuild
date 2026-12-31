#!/usr/bin/env bash
######################################################################
# .deprecated = use `rhx decomposition.init --via shepherd`: whether to cut a
#               wish is asked of its benefits and releases, where this skill
#               asks it of context size alone
#
# .what = review behavior for decomposition need
#
# .why  = enables detection of behaviors that have grown too large
#         for reliable execution, by measurement of context pressure
#         and domain breadth, with recommendation to decompose
#
# usage:
#   review.behavior.sh --of <behavior-name> [--dir <path>]
#
# guarantee:
#   - fail-fast if behavior not found or ambiguous
#   - fail-fast if behavior has no criteria (required for analysis)
#   - idempotent: safe to rerun
######################################################################

set -euo pipefail

echo "🌙 review.behavior (role decomposer) is deprecated; use: rhx decomposition.init --via shepherd --name <name>" >&2

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.reviewBehavior())" -- "$@"
