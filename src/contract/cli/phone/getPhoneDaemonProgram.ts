/**
 * .what = the node program that runs this package's phone daemon, as a detached process spawns it
 * .why = only the contract layer knows its own cli entry point; the domain op that starts a
 *        daemon takes this program as input rather than name the contract itself
 *
 * .note = the entry is named by its absolute path, found from the starter: the grove daemon
 *         runs in the grove dir, where no node_modules sits, so a bare package import would not
 *         load. so the daemon runs the release the starter's tree has installed
 */
export const getPhoneDaemonProgram = (): {
  program: string;
  args: string[];
} => ({
  program: `import(${JSON.stringify(require.resolve('rhachet-roles-bhuild/cli'))}).then(m => m.cli.phoneDaemon())`,
  args: ['run'],
});
