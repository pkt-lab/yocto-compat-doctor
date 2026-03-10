import { HostEnv } from './detect';
import { BranchName, KnownIssue, BranchInfo } from './matrix';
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
export declare function checkCompatibility(hostEnv: HostEnv, branch: BranchName): CheckResult;
export declare function detectBranchFromDir(cwd: string): Promise<BranchName | null>;
//# sourceMappingURL=checker.d.ts.map