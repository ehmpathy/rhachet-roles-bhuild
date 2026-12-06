import { MalfunctionError } from 'helpful-errors';

import { genPhoneAdapters } from '@src/domain.operations/phone/adapters/genPhoneAdapters';
import type { PhoneContext } from '@src/domain.operations/phone/PhoneContext';

/**
 * .what = the adapter seams of a phone context, each of which fails loud if called
 * .why = a clone-to-clone path must never touch slack, the keyrack, or a shell; a suite that
 *        proves the grove path supplies these, so a stray call fails that suite before it can
 *        reach an outside system
 *
 * .note = the adapters are built, as at the composition root, from one slack sdk: a fail-loud one,
 *         or the fake a suite passes in
 */
export const genPhoneContextOfAdaptersUnused = (input?: {
  sdkSlack?: Parameters<typeof genPhoneAdapters>[0]['sdkSlack'];
  daemonRegistry?: PhoneContext['daemonRegistry'];
}): Pick<
  PhoneContext,
  | 'adapters'
  | 'daemonRegistry'
  | 'keyrackGet'
  | 'shx'
  | 'shxTty'
  | 'ttyAsk'
  | 'isTty'
> => {
  const genUnused = (seam: string) => async (): Promise<never> => {
    throw new MalfunctionError(`${seam} was called on a path that must not touch it`);
  };
  return {
    adapters: genPhoneAdapters({
      sdkSlack: input?.sdkSlack ?? {
        authTest: genUnused('sdkSlack.authTest'),
        postMessage: genUnused('sdkSlack.postMessage'),
        usersList: genUnused('sdkSlack.usersList'),
        conversationsList: genUnused('sdkSlack.conversationsList'),
        connectionsOpen: genUnused('sdkSlack.connectionsOpen'),
        conversationsHistory: genUnused('sdkSlack.conversationsHistory'),
        openSocket: () => {
          throw new MalfunctionError(
            'sdkSlack.openSocket was called on a path that must not touch it',
          );
        },
      },
    }),
    daemonRegistry: input?.daemonRegistry ?? {
      findsertOfReplies: genUnused('daemonRegistry.findsertOfReplies'),
    },
    // .note = the keyrack sdk's generic signature cannot be met by a plain fake; this one only throws
    keyrackGet: genUnused('keyrackGet') as unknown as PhoneContext['keyrackGet'],
    shx: genUnused('shx'),
    shxTty: genUnused('shxTty'),
    ttyAsk: genUnused('ttyAsk'),
    isTty: false,
  };
};
