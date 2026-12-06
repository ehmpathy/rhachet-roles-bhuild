import type { keyrack } from 'rhachet/keyrack';

import type { PhoneGroveVerb } from '@src/access/sdks/sdkPhoneGrove';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneAdapterAny } from './adapters/PhoneAdapter';

/**
 * .what = the dependencies every phone operation reads, injected so a test can supply fakes
 * .why = the phone touches three outside things — the tree dirs on this grove, the grove registry, and
 *        rhachet's clones — and each is a boundary a test must control (rule.require.dependency-injection)
 */
export interface PhoneContext {
  /**
   * where the trees on this grove live: `<gitRoot>/<org>/_worktrees/<tree>` or `<gitRoot>/<org>/<tree>`
   */
  gitRoot: string;

  /**
   * the git forest dir, whose `groves/<grove>.json` names each grove known here
   */
  forestDir: string;

  /**
   * this grove's own name: the one `local` is cast to before any address is stored or printed
   */
  groveSelf: string;

  /**
   * the rhachet clone boundary
   */
  sdkClone: {
    getAllClones: (input: { treeDir: string }) => Promise<PhoneTreeClone[]>;
    say: (input: {
      treeDir: string;
      clone: string;
      what: string;
    }) => Promise<RhachetCloneSayRaw>;
  };

  /**
   * the grove connection: runs a peer grove's phone inbox, so a text crosses groves with no
   * daemon on the sender's side
   */
  sdkGrove: {
    call: (input: {
      grove: string;
      tree: string;
      verb: PhoneGroveVerb;
      payload: object;
    }) => Promise<Record<string, unknown>>;
  };

  /**
   * the adapters by first key, each built with its own sdk at the composition root; the core looks
   * one up by name and never names a supplier
   */
  adapters: Record<string, PhoneAdapterAny>;

  /**
   * the grove daemon's registry of trees: a send into an app that answers files its tree on the
   * replies roll, which never drops for quiet, so a reply however late finds its seat
   */
  daemonRegistry: {
    findsertOfReplies: (input: { treeDir: string }) => Promise<void>;
  };

  /**
   * the keyrack read: an adapter's keys are fetched through it, never from env or a file
   */
  keyrackGet: typeof keyrack.get;

  /**
   * runs one shell command and captures its output; the keyrack unlock and del go through it
   */
  shx: (command: string) => Promise<{ stdout: string; stderr: string }>;

  /**
   * runs one shell command attached to the human's terminal, so a hidden prompt reaches them;
   * `phone.auth` writes a key through it, so the secret never passes through this process
   */
  shxTty: (command: string) => Promise<{ exitCode: number }>;

  /**
   * asks the human one question at the terminal and reads one line back, visible as typed;
   * `phone.auth gen` asks which vault keeps a key through it, never a secret
   */
  ttyAsk: (input: { question: string }) => Promise<{ answer: string }>;

  /**
   * whether a human sits at this terminal; a write to the keyrack needs one
   */
  isTty: boolean;
}
