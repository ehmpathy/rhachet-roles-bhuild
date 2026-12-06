# seed S14 · phone-auth-asks-which-vault

## .said

> phone should not default, phone should require to ask which vault

> and explain, if you're on a grove in the camp, you may want --vault aws.secure. otherwise, --vault os.secure

## .settled

- `phone.auth` has no default vault. `gen` with no `--vault` asks which one at its prompt; with no tty and no `--vault`, it refuses and names both
- the ask explains the choice: on a grove in the camp, `aws.params` (every grove reads one token per org); otherwise, `os.secure` (this grove alone)
- the camp vault is keyrack's `aws.params`; keyrack has no `aws.secure` vault, so the name said means `aws.params`
- overturns S13's default of `aws.params`

## .landed

- this route: case=1 [t1], [t1.1]; the vision's surface and claims; F20
