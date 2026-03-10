"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.printReport = printReport;
exports.printJson = printJson;
exports.printCompatibilityMatrix = printCompatibilityMatrix;
const chalk_1 = __importDefault(require("chalk"));
const matrix_1 = require("./matrix");
const PASS = chalk_1.default.green('✔');
const WARN = chalk_1.default.yellow('⚠');
const FAIL = chalk_1.default.red('✖');
function statusIcon(status) {
    switch (status) {
        case 'pass': return PASS;
        case 'warn': return WARN;
        case 'fail': return FAIL;
    }
}
function statusColor(status, text) {
    switch (status) {
        case 'pass': return chalk_1.default.green(text);
        case 'warn': return chalk_1.default.yellow(text);
        case 'fail': return chalk_1.default.red(text);
    }
}
function severityIcon(severity) {
    return severity === 'fail' ? FAIL : WARN;
}
function printDivider(char = '─', width = 72) {
    console.log(chalk_1.default.gray(char.repeat(width)));
}
function printHeader(title) {
    printDivider('─');
    console.log(chalk_1.default.bold.cyan(` ${title}`));
    printDivider('─');
}
function printReport(result, verbose) {
    const { hostEnv, branchInfo, issues, overallStatus } = result;
    console.log('');
    console.log(chalk_1.default.bold.white('  yocto-compat-doctor') + chalk_1.default.gray(' v0.1.0'));
    printDivider('═');
    // Host environment summary
    printHeader('Host Environment');
    console.log(`  GCC Version   : ${chalk_1.default.cyan(hostEnv.gccVersion)} (major: ${chalk_1.default.cyan(String(hostEnv.gccMajor))})`);
    console.log(`  glibc Version : ${chalk_1.default.cyan(hostEnv.glibcVersion)}`);
    console.log(`  Distro        : ${chalk_1.default.cyan(hostEnv.distro)} ${chalk_1.default.cyan(hostEnv.distroVersion)}`);
    console.log('');
    // Branch info
    printHeader(`Yocto Branch: ${branchInfo.name} (${branchInfo.yoctoVersion})`);
    const gccInSupported = branchInfo.supportedGcc.includes(hostEnv.gccMajor);
    const gccStatus = gccInSupported ? 'pass' : (hostEnv.gccMajor > branchInfo.recommendedGccMax ? 'warn' : 'warn');
    console.log(`  Branch        : ${chalk_1.default.cyan(branchInfo.name)}`);
    console.log(`  Yocto Version : ${chalk_1.default.cyan(branchInfo.yoctoVersion)}`);
    console.log(`  Supported GCC : ${chalk_1.default.cyan(branchInfo.supportedGcc.join(', '))}`);
    console.log(`  Max Tested GCC: ${chalk_1.default.cyan(String(branchInfo.recommendedGccMax))}`);
    console.log(`  Your GCC      : ${statusColor(gccStatus, String(hostEnv.gccMajor))} ${statusIcon(gccStatus)}`);
    console.log('');
    // Issues
    const triggeredIssues = issues.filter(i => i.triggered);
    if (triggeredIssues.length === 0) {
        printHeader('Compatibility Checks');
        console.log(`  ${PASS} ${chalk_1.default.green('No known issues detected for this GCC version.')}`);
        if (verbose) {
            console.log('');
            console.log(chalk_1.default.gray('  Checked issues:'));
            for (const item of issues) {
                console.log(chalk_1.default.gray(`    ${PASS} ${item.issue.id} (not triggered)`));
            }
        }
    }
    else {
        printHeader(`Issues Found: ${triggeredIssues.length}`);
        for (const item of triggeredIssues) {
            const { issue } = item;
            console.log(`  ${severityIcon(issue.severity)} ${chalk_1.default.bold(issue.recipe)}`);
            console.log(`    ${chalk_1.default.yellow('Issue:')}  ${issue.description}`);
            if (verbose) {
                console.log(`    ${chalk_1.default.gray('Detail:')} ${issue.detail}`);
            }
            console.log(`    ${chalk_1.default.cyan('Fixes:')}`);
            for (const fix of issue.fixes) {
                console.log(`      ${chalk_1.default.gray('$')} ${fix}`);
            }
            console.log('');
        }
    }
    // GCC above recommended max warning (no specific issue but still risky)
    if (triggeredIssues.length === 0 && hostEnv.gccMajor > branchInfo.recommendedGccMax) {
        console.log(`  ${WARN} ${chalk_1.default.yellow(`GCC ${hostEnv.gccMajor} exceeds max tested GCC ${branchInfo.recommendedGccMax} for ${branchInfo.name}.`)}`);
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
        console.log(chalk_1.default.red('  Your host GCC is known to break one or more recipes for this branch.'));
        console.log(chalk_1.default.red('  Apply the fixes above before running bitbake.'));
    }
    else if (overallStatus === 'warn') {
        console.log(chalk_1.default.yellow('  Potential compatibility issues detected. Review warnings above.'));
    }
    else {
        console.log(chalk_1.default.green('  Host environment looks compatible. Happy baking!'));
    }
    console.log('');
}
function printJson(result) {
    console.log(JSON.stringify(result, null, 2));
}
function printCompatibilityMatrix() {
    console.log('');
    console.log(chalk_1.default.bold.cyan('Yocto Branch Compatibility Matrix'));
    printDivider('─', 72);
    console.log(chalk_1.default.bold('Branch'.padEnd(14)) +
        chalk_1.default.bold('Yocto'.padEnd(10)) +
        chalk_1.default.bold('Max GCC'.padEnd(10)) +
        chalk_1.default.bold('Supported GCC'));
    printDivider('─', 72);
    for (const [, info] of Object.entries(matrix_1.BRANCHES)) {
        console.log(chalk_1.default.cyan(info.name.padEnd(14)) +
            info.yoctoVersion.padEnd(10) +
            String(info.recommendedGccMax).padEnd(10) +
            info.supportedGcc.join(', '));
    }
    printDivider('─', 72);
    console.log('');
}
//# sourceMappingURL=report.js.map