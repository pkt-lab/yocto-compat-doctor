import chalk from 'chalk';
import { CheckResult, IssueResult } from './checker';
import { BranchName, BRANCHES, BranchInfo } from './matrix';

const PASS = chalk.green('✔');
const WARN = chalk.yellow('⚠');
const FAIL = chalk.red('✖');

function statusIcon(status: 'pass' | 'warn' | 'fail'): string {
  switch (status) {
    case 'pass': return PASS;
    case 'warn': return WARN;
    case 'fail': return FAIL;
  }
}

function statusColor(status: 'pass' | 'warn' | 'fail', text: string): string {
  switch (status) {
    case 'pass': return chalk.green(text);
    case 'warn': return chalk.yellow(text);
    case 'fail': return chalk.red(text);
  }
}

function severityIcon(severity: 'warn' | 'fail'): string {
  return severity === 'fail' ? FAIL : WARN;
}

function printDivider(char = '─', width = 72): void {
  console.log(chalk.gray(char.repeat(width)));
}

function printHeader(title: string): void {
  printDivider('─');
  console.log(chalk.bold.cyan(` ${title}`));
  printDivider('─');
}

export function printReport(result: CheckResult, verbose: boolean): void {
  const { hostEnv, branchInfo, issues, overallStatus } = result;

  console.log('');
  console.log(chalk.bold.white('  yocto-compat-doctor') + chalk.gray(' v0.1.0'));
  printDivider('═');

  // Host environment summary
  printHeader('Host Environment');
  console.log(`  GCC Version   : ${chalk.cyan(hostEnv.gccVersion)} (major: ${chalk.cyan(String(hostEnv.gccMajor))})`);
  console.log(`  glibc Version : ${chalk.cyan(hostEnv.glibcVersion)}`);
  console.log(`  Distro        : ${chalk.cyan(hostEnv.distro)} ${chalk.cyan(hostEnv.distroVersion)}`);
  console.log('');

  // Branch info
  printHeader(`Yocto Branch: ${branchInfo.name} (${branchInfo.yoctoVersion})`);
  const gccInSupported = branchInfo.supportedGcc.includes(hostEnv.gccMajor);
  const gccStatus = gccInSupported ? 'pass' : (hostEnv.gccMajor > branchInfo.recommendedGccMax ? 'warn' : 'warn');
  console.log(`  Branch        : ${chalk.cyan(branchInfo.name)}`);
  console.log(`  Yocto Version : ${chalk.cyan(branchInfo.yoctoVersion)}`);
  console.log(`  Supported GCC : ${chalk.cyan(branchInfo.supportedGcc.join(', '))}`);
  console.log(`  Max Tested GCC: ${chalk.cyan(String(branchInfo.recommendedGccMax))}`);
  console.log(`  Your GCC      : ${statusColor(gccStatus, String(hostEnv.gccMajor))} ${statusIcon(gccStatus)}`);
  console.log('');

  // Issues
  const triggeredIssues = issues.filter(i => i.triggered);

  if (triggeredIssues.length === 0) {
    printHeader('Compatibility Checks');
    console.log(`  ${PASS} ${chalk.green('No known issues detected for this GCC version.')}`);
    if (verbose) {
      console.log('');
      console.log(chalk.gray('  Checked issues:'));
      for (const item of issues) {
        console.log(chalk.gray(`    ${PASS} ${item.issue.id} (not triggered)`));
      }
    }
  } else {
    printHeader(`Issues Found: ${triggeredIssues.length}`);
    for (const item of triggeredIssues) {
      const { issue } = item;
      console.log(`  ${severityIcon(issue.severity)} ${chalk.bold(issue.recipe)}`);
      console.log(`    ${chalk.yellow('Issue:')}  ${issue.description}`);
      if (verbose) {
        console.log(`    ${chalk.gray('Detail:')} ${issue.detail}`);
      }
      console.log(`    ${chalk.cyan('Fixes:')}`);
      for (const fix of issue.fixes) {
        console.log(`      ${chalk.gray('$')} ${fix}`);
      }
      console.log('');
    }
  }

  // GCC above recommended max warning (no specific issue but still risky)
  if (triggeredIssues.length === 0 && hostEnv.gccMajor > branchInfo.recommendedGccMax) {
    console.log(`  ${WARN} ${chalk.yellow(`GCC ${hostEnv.gccMajor} exceeds max tested GCC ${branchInfo.recommendedGccMax} for ${branchInfo.name}.`)}`);
    console.log(`     Builds may work but are untested upstream. Proceed with caution.`);
    console.log('');
  }

  // Overall status
  printDivider('═');
  const overallLabel = overallStatus.toUpperCase();
  const statusLine = `  Overall Status: ${statusColor(overallStatus, overallLabel)} ${statusIcon(overallStatus)}`;
  console.log(statusLine);
  printDivider('═');
  console.log('');

  if (overallStatus === 'fail') {
    console.log(chalk.red('  Your host GCC is known to break one or more recipes for this branch.'));
    console.log(chalk.red('  Apply the fixes above before running bitbake.'));
  } else if (overallStatus === 'warn') {
    console.log(chalk.yellow('  Potential compatibility issues detected. Review warnings above.'));
  } else {
    console.log(chalk.green('  Host environment looks compatible. Happy baking!'));
  }
  console.log('');
}

export function printJson(result: CheckResult): void {
  console.log(JSON.stringify(result, null, 2));
}

export function printCompatibilityMatrix(): void {
  console.log('');
  console.log(chalk.bold.cyan('Yocto Branch Compatibility Matrix'));
  printDivider('─', 72);
  console.log(
    chalk.bold('Branch'.padEnd(14)) +
    chalk.bold('Yocto'.padEnd(10)) +
    chalk.bold('Max GCC'.padEnd(10)) +
    chalk.bold('Supported GCC')
  );
  printDivider('─', 72);
  for (const [, info] of Object.entries(BRANCHES) as [BranchName, BranchInfo][]) {
    console.log(
      chalk.cyan(info.name.padEnd(14)) +
      info.yoctoVersion.padEnd(10) +
      String(info.recommendedGccMax).padEnd(10) +
      info.supportedGcc.join(', ')
    );
  }
  printDivider('─', 72);
  console.log('');
}
