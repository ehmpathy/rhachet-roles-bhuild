import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir } from 'test-fns';

import { asTempDirSlug } from './asTempDirSlug';

export interface TestGitRepo {
  repoDir: string;
  cleanup: () => void;
}

/**
 * .what = creates a minimal git repo for testing
 * .why  = centralizes git repo setup to avoid duplication and ensure
 *         consistent configuration (e.g., -b main to suppress git 3.0 warnings)
 */
export const genTestGitRepo = (input?: {
  prefix?: string;
  branchName?: string;
  copyFrom?: string; // copy fixture contents before git init
  commitGlob?: string; // what to commit initially (defaults to '.')
}): TestGitRepo => {
  // made by genTempDir, so a run that wires the autoprune hooks reclaims it
  //    at its teardown; a bare mkdtemp in os.tmpdir() is never removed
  const prefix = input?.prefix ?? 'test-git-repo-';
  const repoDir = genTempDir({ slug: asTempDirSlug({ prefix }) });

  // copy fixture contents if provided
  if (input?.copyFrom) {
    execSync(`cp -a ${input.copyFrom}/. ${repoDir}/`);
  } else {
    // create default README for initial commit
    fs.writeFileSync(path.join(repoDir, 'README.md'), '# Test');
  }

  // init git repo with main branch to suppress git 3.0 warning
  execSync('git init -b main', { cwd: repoDir });
  execSync('git config user.email "test@test.com"', { cwd: repoDir });
  execSync('git config user.name "Test"', { cwd: repoDir });

  // create initial commit (required for branch operations)
  const commitGlob = input?.commitGlob ?? '.';
  execSync(`git add ${commitGlob}`, { cwd: repoDir });
  execSync('git commit -m "initial"', { cwd: repoDir });

  // checkout requested branch if different from main
  if (input?.branchName && input.branchName !== 'main') {
    execSync(`git checkout -b "${input.branchName}"`, { cwd: repoDir });
  }

  return {
    repoDir,
    cleanup: () => {}, // no-op: the run's autoprune teardown reclaims the dir
  };
};
