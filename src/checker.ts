import { HostEnv } from './detect';
import { BranchName, BRANCHES, KNOWN_ISSUES, KnownIssue, BranchInfo } from './matrix';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface CheckResult {
  branch: BranchName;
  branchInfo: BranchInfo;
  hostEnv: HostEnv;
  issues: IssueResult[];
  overallStatus: 'pass' | 'warn' | 'fail';
}

export interface IssueResult {
  issue: KnownIssue;
  triggered: boolean;
}

export function checkCompatibility(hostEnv: HostEnv, branch: BranchName): CheckResult {
  const branchInfo = BRANCHES[branch];
  const relevantIssues = KNOWN_ISSUES.filter(i => i.branch === branch);
  const issues: IssueResult[] = relevantIssues.map(issue => ({
    issue,
    triggered: hostEnv.gccMajor >= issue.gccMinMajor,
  }));

  const triggeredIssues = issues.filter(i => i.triggered);
  let overallStatus: 'pass' | 'warn' | 'fail' = 'pass';
  if (triggeredIssues.some(i => i.issue.severity === 'fail')) overallStatus = 'fail';
  else if (triggeredIssues.some(i => i.issue.severity === 'warn')) overallStatus = 'warn';

  // Also warn if GCC is above recommendedGccMax but no specific issue triggered
  if (overallStatus === 'pass' && hostEnv.gccMajor > branchInfo.recommendedGccMax) {
    overallStatus = 'warn';
  }

  return { branch, branchInfo, hostEnv, issues, overallStatus };
}

// Auto-detect branch from local.conf or bblayers.conf
export async function detectBranchFromDir(cwd: string): Promise<BranchName | null> {
  const branchNames: BranchName[] = ['scarthgap', 'nanbield', 'mickledore', 'kirkstone', 'dunfell'];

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
    } catch {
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
    } catch {
      // continue
    }
  }

  return null;
}
