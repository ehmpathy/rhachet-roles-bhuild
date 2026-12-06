import { genSdkSlack, type SdkSlack } from './sdkSlack';

/**
 * .what = the slack sdk, built on its first call rather than at the composition root
 * .why = the sdk refuses a malformed api url when built; a cli call that never posts to slack (a
 *        text from one clone to another) must not fail for a slack env it does not use. the
 *        refusal then lands on the first slack call, where it is the cause
 */
export const genSdkSlackLazy = (input: {
  apiUrl: string | null;
  timeoutMs: number;
}): SdkSlack => {
  // .note = deliberate mutation: the built sdk is kept, so one call builds it once
  const built: { sdk: SdkSlack | null } = { sdk: null };
  const getSdk = (): SdkSlack => {
    if (!built.sdk) built.sdk = genSdkSlack(input);
    return built.sdk;
  };
  return {
    authTest: async (call) => getSdk().authTest(call),
    postMessage: async (call) => getSdk().postMessage(call),
    usersList: async (call) => getSdk().usersList(call),
    conversationsList: async (call) => getSdk().conversationsList(call),
    connectionsOpen: async (call) => getSdk().connectionsOpen(call),
    conversationsHistory: async (call) => getSdk().conversationsHistory(call),
    openSocket: (call) => getSdk().openSocket(call),
  };
};
