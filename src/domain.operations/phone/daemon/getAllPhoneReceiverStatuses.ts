import {
  daoPhoneDaemonReceivers,
  type PhoneDaemonReceiver,
  type PhoneDaemonReceiverStatus,
} from '@src/access/daos/daoPhoneDaemonReceivers';

/**
 * .what = each receiver the grove daemon is to listen on, with what the daemon last saw of it
 * .why = `phone.daemon get` runs apart from the daemon; it reads the registrations and the status
 *        the daemon wrote beside each, so a human sees whether his replies are heard
 * .note = a registration file that does not parse is left out here; the daemon logs it by path
 */
export const getAllPhoneReceiverStatuses = async (input: {
  daemonDir: string;
}): Promise<
  {
    receiver: PhoneDaemonReceiver;
    status: PhoneDaemonReceiverStatus | null;
  }[]
> => {
  const { receivers } = await daoPhoneDaemonReceivers.getAll(input);
  return Promise.all(
    receivers.map(async (receiver) => ({
      receiver,
      status: await daoPhoneDaemonReceivers.getOneStatus({
        daemonDir: input.daemonDir,
        receiver,
      }),
    })),
  );
};
