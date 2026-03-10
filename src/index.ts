#!/usr/bin/env node

import { Command } from 'commander';
import { detectHostEnv } from './detect';
import { BranchName, BRANCHES } from './matrix';
import { checkCompatibility, detectBranchFromDir } from './checker';
import { printReport, printJson, printCompatibilityMatrix } from './report';

const BRANCH_CHOICES: BranchName[] = ['dunfell', 'kirkstone', 'mickledore', 'nanbield', 'scarthgap'];

const program = new Command();

program
  .name('yocto-compat-doctor')
  .description('Check host GCC/glibc compatibility against Yocto BSP branches before running bitbake')
  .version('0.1.0');

program
  .option('-b, --yocto-branch <branch>', `Yocto branch to check against (${BRANCH_CHOICES.join(', ')})`)
  .option('-j, --json', 'Output results as JSON (machine-readable)')
  .option('-v, --verbose', 'Show extra detail including issue descriptions and full fix instructions')
  .option('--list-branches', 'Print the compatibility matrix and exit')
  .action(async (options: { yoctoBranch?: string; json?: boolean; verbose?: boolean; listBranches?: boolean }) => {
    if (options.listBranches) {
      printCompatibilityMatrix();
      process.exit(0);
    }

    // Validate branch if provided
    if (options.yoctoBranch && !BRANCH_CHOICES.includes(options.yoctoBranch as BranchName)) {
      console.error(
        `Error: Invalid branch "${options.yoctoBranch}". Valid choices: ${BRANCH_CHOICES.join(', ')}`
      );
      process.exit(2);
    }

    let branch: BranchName | null = options.yoctoBranch as BranchName | undefined ?? null;

    // Detect host environment
    let hostEnv;
    try {
      hostEnv = await detectHostEnv();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Error detecting host environment: ${msg}`);
      process.exit(2);
    }

    // Auto-detect branch from CWD if not specified
    if (!branch) {
      const cwd = process.cwd();
      branch = await detectBranchFromDir(cwd);
      if (branch && !options.json) {
        console.error(`Auto-detected branch: ${branch} (from project files)`);
      }
    }

    // If still no branch, error out with helpful message
    if (!branch) {
      if (!options.json) {
        console.error('');
        console.error('Error: No Yocto branch specified and could not auto-detect from current directory.');
        console.error('');
        console.error('Please specify a branch with --yocto-branch:');
        for (const b of BRANCH_CHOICES) {
          const info = BRANCHES[b];
          console.error(`  --yocto-branch ${b.padEnd(12)} (Yocto ${info.yoctoVersion}, max GCC ${info.recommendedGccMax})`);
        }
        console.error('');
        console.error('Example:');
        console.error('  yocto-compat-doctor --yocto-branch scarthgap');
        console.error('');
      } else {
        console.log(JSON.stringify({ error: 'No branch specified and could not auto-detect' }, null, 2));
      }
      process.exit(2);
    }

    const result = checkCompatibility(hostEnv, branch);

    if (options.json) {
      printJson(result);
    } else {
      printReport(result, options.verbose ?? false);
    }

    // Exit codes: 0=pass, 1=warnings, 2=failures
    switch (result.overallStatus) {
      case 'pass':
        process.exit(0);
      case 'warn':
        process.exit(1);
      case 'fail':
        process.exit(2);
    }
  });

program.parse(process.argv);
