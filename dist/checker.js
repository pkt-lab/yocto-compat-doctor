"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkCompatibility = checkCompatibility;
exports.detectBranchFromDir = detectBranchFromDir;
const matrix_1 = require("./matrix");
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
function checkCompatibility(hostEnv, branch) {
    const branchInfo = matrix_1.BRANCHES[branch];
    const relevantIssues = matrix_1.KNOWN_ISSUES.filter(i => i.branch === branch);
    const issues = relevantIssues.map(issue => ({
        issue,
        triggered: hostEnv.gccMajor >= issue.gccMinMajor,
    }));
    const triggeredIssues = issues.filter(i => i.triggered);
    let overallStatus = 'pass';
    if (triggeredIssues.some(i => i.issue.severity === 'fail'))
        overallStatus = 'fail';
    else if (triggeredIssues.some(i => i.issue.severity === 'warn'))
        overallStatus = 'warn';
    // Also warn if GCC is above recommendedGccMax but no specific issue triggered
    if (overallStatus === 'pass' && hostEnv.gccMajor > branchInfo.recommendedGccMax) {
        overallStatus = 'warn';
    }
    return { branch, branchInfo, hostEnv, issues, overallStatus };
}
// Auto-detect branch from local.conf or bblayers.conf
async function detectBranchFromDir(cwd) {
    const branchNames = ['scarthgap', 'nanbield', 'mickledore', 'kirkstone', 'dunfell'];
    // Files to search for branch hints
    const candidateFiles = [
        path.join(cwd, 'conf', 'local.conf'),
        path.join(cwd, 'conf', 'bblayers.conf'),
        path.join(cwd, 'build', 'conf', 'local.conf'),
        path.join(cwd, 'build', 'conf', 'bblayers.conf'),
        path.join(cwd, '.yocto-branch'),
    ];
    for (const filePath of candidateFiles) {
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            const lowerContent = content.toLowerCase();
            for (const branch of branchNames) {
                if (lowerContent.includes(branch)) {
                    return branch;
                }
            }
        }
        catch {
            // File doesn't exist or isn't readable, continue
        }
    }
    // Try searching parent directories for a meta-poky layer with branch info
    const metaPokyPaths = [
        path.join(cwd, 'layers', 'meta-poky'),
        path.join(cwd, 'sources', 'meta-poky'),
        path.join(cwd, '..', 'meta-poky'),
        path.join(cwd, 'meta-poky'),
    ];
    for (const metaPath of metaPokyPaths) {
        try {
            const confFile = path.join(metaPath, 'conf', 'distro', 'poky.conf');
            const content = await fs.readFile(confFile, 'utf-8');
            const lowerContent = content.toLowerCase();
            for (const branch of branchNames) {
                if (lowerContent.includes(branch)) {
                    return branch;
                }
            }
        }
        catch {
            // continue
        }
    }
    return null;
}
//# sourceMappingURL=checker.js.map