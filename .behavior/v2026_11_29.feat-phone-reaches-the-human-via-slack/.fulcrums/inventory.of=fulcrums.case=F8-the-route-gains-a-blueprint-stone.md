# F8 · the route gains a blueprint stone

- **fork**: drive `5.1.execution.from_vision` straight from the approved vision (the route as bound) · add a blueprint stone first
- **taken**: add `3.3.1.blueprint.product`, from `src/domain.operations/behavior/init/templates/3.3.1.blueprint.product.stone`, via `rhx route.stone.add`
- **why**: the wisher named a blueprint that goes to the commander for review (S5); the route had none, and code written before that review is a dirty rework if the commander disagrees
- **rework**: clean: one stone file; `rhx route.stone.del` takes it back
- **confidence**: 85%. the stone has no guard: a guard edit needs `rhx route.mutate grant allow`, a human's lever. so the commander's review is a stop the driver keeps, not a gate the route enforces
- **where**: `$route/3.3.1.blueprint.product.stone`
