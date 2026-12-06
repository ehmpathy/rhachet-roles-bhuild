# F4 · the connect is one rerunnable skill

- **fork**: a wizard that prompts step by step · a brief the human reads · `phone.slack set [--human <name>]`, which reads what is in place and prints the one next step, every run
- **taken**: the rerunnable skill. it is idempotent, it never takes a secret (it names the keyrack command, whose prompt is hidden), and a human who stops halfway resumes by a rerun. the prefilled manifest url (`api.slack.com/apps?new_app=1&manifest_json=…`) makes step 1 one click
- **rework**: clean: the steps are a list in one operation
- **confidence**: 80%. the skill cannot see a slack app until a token proves it, so step 1 reads ✓ on trust until step 3
- **where**: case=1, case=2
- **verdict**: the rerunnable walk stands; its verb moves (S7, S8). there is no `phone.slack` skill: the walk runs inside `phone.contacts set --address slack://…`. see F13
