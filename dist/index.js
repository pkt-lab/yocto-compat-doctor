#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const detect_1 = require("./detect");
const matrix_1 = require("./matrix");
const checker_1 = require("./checker");
const report_1 = require("./report");
const BRANCH_CHOICES = ['dunfell', 'kirkstone', 'mickledore', 'nanbield', 'scarthgap'];
const program = new commander_1.Command();
program
    .name('yocto-compat-doctor')
    .description('Check host GCC/glibc compatibility against Yocto BSP branches before running bitbake')
    .version('0.1.0');
program
    .option('-b, --yocto-branch <branch>', `Yocto branch to check against (${BRANCH_CHOICES.join(', ')})`)
    .option('-j, --json', 'Output results as JSON (machine-readable)')
    .option('-v, --verbose', 'Show extra detail including issue descriptions and full fix instructions')
    .option('--list-branches', 'Print the compatibility matrix and exit')
    .action(async (options) => {
    if (options.listBranches) {
        (0, report_1.printCompatibilityMatrix)();
        process.exit(0);
    }
    // Validate branch if provided
    if (options.yoctoBranch && !BRANCH_CHOICES.includes(options.yoctoBranch)) {
        console.error(`Error: Invalid branch "${options.yoctoBranch}". Valid choices: ${BRANCH_CHOICES.join(', ')}`);
        process.exit(2);
    }
    let branch = options.yoctoBranch ?? null;
    // Detect host environment
    let hostEnv;
    try {
        hostEnv = await (0, detect_1.detectHostEnv)();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Error detecting host environment: ${msg}`);
        process.exit(2);
    }
    // Auto-detect branch from CWD if not specified
    if (!branch) {
        const cwd = process.cwd();
        branch = await (0, checker_1.detectBranchFromDir)(cwd);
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
                const info = matrix_1.BRANCHES[b];
                console.error(`  --yocto-branch ${b.padEnd(12)} (Yocto ${info.yoctoVersion}, max GCC ${info.recommendedGccMax})`);
            }
            console.error('');
            console.error('Example:');
            console.error('  yocto-compat-doctor --yocto-branch scarthgap');
            console.error('');
        }
        else {
            console.log(JSON.stringify({ error: 'No branch specified and could not auto-detect' }, null, 2));
        }
        process.exit(2);
    }
    const result = (0, checker_1.checkCompatibility)(hostEnv, branch);
    if (options.json) {
        (0, report_1.printJson)(result);
    }
    else {
        (0, report_1.printReport)(result, options.verbose ?? false);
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
//# sourceMappingURL=index.js.map