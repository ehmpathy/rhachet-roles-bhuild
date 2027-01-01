# F05 — the laptop → grove push fault (text 37996409): cause best-guessed, repair made cause-agnostic

## .the facts

- `sdkPhoneGrove.ts:148-156` throws `the grove connection gave no answer` when the remote exit is non-zero, or the last stdout line is not json
- the reason the sender keeps is `asPhoneErrorHeadline` of that error: the headline alone. the far side's stderr (`metadata.stderr`, up to 2000 chars) is dropped, so the director cannot see why
- ruled out: node off PATH in a non-interactive ssh. `~/.zshenv` on this grove adds fnm's default bin and runs `fnm env` for every zsh, ssh commands included
- the remote command runs `node -e "import('rhachet-roles-bhuild/cli')…"` inside the RECEIVER's tree, so the receiver tree's installed version decides; `./cli` is exported in 0.26.0 (`package.json:20`), the release that added the phone

- `exitCode !== 0` covers ssh's own exit 255 too: a connect or auth failure reads the same `gave no answer` as a node failure on the far side
- probed 2026-12-04 from this grove: sshd here answers (`Permission denied (publickey)` for this grove's own key, as expected). the bare name `grove-ahbode-hetzner-v20261119` resolves by public dns to `2a01:4f8:262:1f46::2`, not the tailnet ip `100.124.55.113`; an alias with that bare `HostName` on pop-os may route over the public internet, not the tailnet

## .the candidate causes

| cause | fits the symptom | discriminated by |
|---|---|---|
| ssh exit 255: pop-os's key not in camper's `authorized_keys` here | yes | poc step 1: `ssh <alias> true` from pop-os |
| ssh exit 255: the alias resolves to the public ip, which drops or refuses | yes | the same; then `HostName` to the `.ts.net` name or the 100.x ip |
| node exit 1: the receiver tree's rhachet-roles-bhuild lacks `./cli` | yes | poc step 1 passes, the push still fails; the stderr tail names `ERR_PACKAGE_PATH_NOT_EXPORTED` |

## .narrowed 2026-12-04

the shepherd tree is `rhachet-briefs-ahbode.beav.feat-shepherd-pro-support-asks-roadmap` (director). its `package.json:81` declares `"rhachet-roles-bhuild": "0.26.0"` (`rhx git.repo.get lines --tree`), and its pnpm link resolves to `rhachet-roles-bhuild@0.26.0`. 0.26.0 exports `./cli`, so cause 3 is refuted: the fault is ssh-level (cause 1 or 2). the preflight still ships, since a tree on an older release meets it next. poc step 1 tells 1 from 2: the alias versus the tailnet ip `100.124.55.113`.

## .the fork

- **A (taken)**: best-guess the cause as a receiver tree whose installed rhachet-roles-bhuild lacks `./cli` (pre-0.26.0), and make the repair cause-agnostic:
  1. the remote command first checks that `rhachet-roles-bhuild/cli` resolves in the tree; if not, it answers `{"outcome":"REFUSED","reason":"<tree> on <grove> has no phone inbox (rhachet-roles-bhuild <version or absent>); upgrade it there: rhx set.package.upgrade rhachet-roles-bhuild"}`
  2. a fault that remains keeps the last line of the far stderr in its reason
- **B**: halt until the shepherd tree's stderr is read by hand

## .taken, why

A ships the repair the wish's item 3 asks for whatever the cause, and the next fault names its own cause. the cross-tree read is forbidden from this tree (hook `forbid-cross-repo-access`), so the version is confirmed at the live proof, not before.

## .rework

clean: two edits in `sdkPhoneGrove.ts` (`asRemoteCommand`, the fault's reason).

## .confidence — 40% on the cause, 85% on the repair, low because

three causes fit the symptom (table above) and none is confirmed from this tree. the repair stands for all three: the stderr tail names an ssh 255 as plainly as a node error, and the preflight turns the third into a true REFUSED. if the cause is ssh, the pull pick rests on the same ssh, so poc step 1 gates the build.

## .where

`src/access/sdks/sdkPhoneGrove.ts` · `src/domain.operations/phone/text/setPhoneTextCopies.ts:82-93`
