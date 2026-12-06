import { type SdkSlack, SdkSlackApiUrlError } from '@src/access/sdks/sdkSlack';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

/**
 * .what = the slack sdk, with its refusal of a foreign api url recast as a phone refusal
 * .why = the sdk refuses an api url off slack before a token can leave; a human reads that
 *        refusal as every other phone refusal reads: a vibe line, the headline, then the url and
 *        the fix as branches, never a raw json block of metadata
 *
 * .note = only `SdkSlackApiUrlError` is recast; every other error passes through untouched
 */
export const withPhoneSlackApiUrlRefusal = (input: {
  sdk: SdkSlack;
}): SdkSlack => ({
  authTest: async (call) => input.sdk.authTest(call).catch(asRefusalOrRethrow),
  postMessage: async (call) =>
    input.sdk.postMessage(call).catch(asRefusalOrRethrow),
  usersList: async (call) =>
    input.sdk.usersList(call).catch(asRefusalOrRethrow),
  conversationsList: async (call) =>
    input.sdk.conversationsList(call).catch(asRefusalOrRethrow),
  connectionsOpen: async (call) =>
    input.sdk.connectionsOpen(call).catch(asRefusalOrRethrow),
  conversationsHistory: async (call) =>
    input.sdk.conversationsHistory(call).catch(asRefusalOrRethrow),
  openSocket: (call) => {
    try {
      return input.sdk.openSocket(call);
    } catch (error) {
      return asRefusalOrRethrow(error);
    }
  },
});

/**
 * .what = throws the phone refusal for a foreign api url, or rethrows any other error as is
 */
const asRefusalOrRethrow = (error: unknown): never => {
  if (!(error instanceof SdkSlackApiUrlError)) throw error;
  throw genPhoneRefusal({
    vibe: 'bummer, that slack api url is not slack',
    headline: error.reason,
    nodes: [
      { text: `apiUrl: ${error.apiUrl}` },
      { text: 'fix: unset PHONE_SLACK_API_URL' },
    ],
  });
};
