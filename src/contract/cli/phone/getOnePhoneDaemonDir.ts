import { homedir } from 'os';
import { join } from 'path';

/**
 * .what = the grove daemon's dir: its lock, its log, the trees it serves, its receivers
 * .why = one daemon per grove needs one home per grove, outside any tree; a test points it at a
 *        temp dir via PHONE_DAEMON_DIR, so no test run ever reaches the human's live daemon
 */
export const getOnePhoneDaemonDir = (input: {
  env: NodeJS.ProcessEnv;
}): string =>
  input.env.PHONE_DAEMON_DIR ||
  join(homedir(), '.rhachet/storage/repo=bhuild/role=dispatcher/phone.daemon');
