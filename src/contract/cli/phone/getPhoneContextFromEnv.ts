import { homedir, hostname } from 'os';
import { join } from 'path';
import { keyrack } from 'rhachet/keyrack';

import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { genSdkSlackLazy } from '@src/access/sdks/genSdkSlackLazy';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';
import { genSdkRhachetClone } from '@src/access/sdks/sdkRhachetClone';
import { genPhoneAdapters } from '@src/domain.operations/phone/adapters/genPhoneAdapters';
import { PHONE_SLACK_LIMITS } from '@src/domain.operations/phone/adapters/slack/PHONE_SLACK_LIMITS';
import { withPhoneSlackApiUrlRefusal } from '@src/domain.operations/phone/adapters/slack/withPhoneSlackApiUrlRefusal';
import type { PhoneContext } from '@src/domain.operations/phone/PhoneContext';
import { withPhoneRosterMemo } from '@src/domain.operations/phone/withPhoneRosterMemo';
import { shx } from '@src/infra/shell/shx';
import { shxTty } from '@src/infra/shell/shxTty';
import { ttyAsk } from '@src/infra/shell/ttyAsk';

import { getOnePhoneDaemonDir } from './getOnePhoneDaemonDir';

/**
 * .what = the phone context a cli builds from its env
 * .why = each outside dependency is named once, at the contract layer, and injected below
 *
 * .note = env overrides, each optional:
 *         - PHONE_GROVE: this grove's name; default the hostname (A4)
 *         - PHONE_GIT_ROOT, else CREWWORK_GIT_ROOT: where trees live; default ~/git
 *         - GIT_FOREST_DIR: the grove registry root; default ~/.git.forest
 *         - PHONE_RHACHET_BIN: the rhachet cli to call; default the one this package depends on
 *         - PHONE_SSH_BIN: the ssh that carries a text to another grove; default `ssh`
 *         - PHONE_SLACK_API_URL: a loopback slack for tests; default slack.com, any other host refused
 * .note = `roster: 'memo'` reads each tree's roster once per call: a one-shot verb reads the
 *         same roster from several steps, and each read execs rhachet. the daemon lives long and
 *         must see a peer come and go, so it reads `live` and memoizes per tick instead
 * .note = `isTty` reads the real stdin alone; no env flag stands in for it. the human-only acts
 *         (a slack grant, `phone.auth`) gate on it, and a clone can set any env var (a001)
 */
export const getPhoneContextFromEnv = (input: {
  env: NodeJS.ProcessEnv;
  roster: 'memo' | 'live';
}): PhoneContext => {
  const sdkClone = genSdkRhachetClone({
    bin: input.env.PHONE_RHACHET_BIN || null,
  });
  const forestDir = input.env.GIT_FOREST_DIR || join(homedir(), '.git.forest');
  return {
    groveSelf: input.env.PHONE_GROVE || hostname(),
    gitRoot:
      input.env.PHONE_GIT_ROOT ||
      input.env.CREWWORK_GIT_ROOT ||
      join(homedir(), 'git'),
    forestDir,
    sdkClone:
      input.roster === 'memo' ? withPhoneRosterMemo({ sdkClone }) : sdkClone,
    sdkGrove: genSdkPhoneGrove({
      sshBin: input.env.PHONE_SSH_BIN || null,
      forestDir,
    }),
    adapters: genPhoneAdapters({
      sdkSlack: withPhoneSlackApiUrlRefusal({
        sdk: genSdkSlackLazy({
          apiUrl: input.env.PHONE_SLACK_API_URL || null,
          timeoutMs: PHONE_SLACK_LIMITS.callTimeoutMs,
        }),
      }),
    }),
    daemonRegistry: {
      findsertOfReplies: ({ treeDir }) =>
        daoPhoneDaemonRegistry.findsertOfReplies({
          daemonDir: getOnePhoneDaemonDir({ env: input.env }),
          treeDir,
        }),
    },
    keyrackGet: keyrack.get.bind(keyrack),
    shx: (command) => shx(command),
    shxTty,
    ttyAsk,
    isTty: process.stdin.isTTY === true,
  };
};
