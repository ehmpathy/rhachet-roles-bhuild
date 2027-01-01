/**
 * .what = the node program that runs this package's phone exchange, as a detached process spawns it
 * .why = only the contract layer knows its own cli entry point; `genPhoneExchange` takes this
 *        program as input rather than name the contract itself
 *
 * .note = the cli module is named by absolute path, resolved from the caller's tree: the exchange
 *         runs in its own dir under the rhachet storage, where no node_modules can resolve a bare
 *         package name, and it loads the package of the tree that started it, as a tree daemon does
 */
export const getPhoneExchangeProgram = (input: {
  cwd: string;
}): {
  program: string;
  args: string[];
} => {
  const pathOfCli = require.resolve('rhachet-roles-bhuild/cli', {
    paths: [input.cwd],
  });
  return {
    program: `import(${JSON.stringify(pathOfCli)}).then(m => m.cli.phoneDaemon())`,
    args: ['exchange'],
  };
};
