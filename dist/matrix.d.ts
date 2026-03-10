export type BranchName = 'kirkstone' | 'scarthgap' | 'mickledore' | 'nanbield' | 'dunfell';
export interface KnownIssue {
    id: string;
    branch: BranchName;
    gccMinMajor: number;
    severity: 'warn' | 'fail';
    recipe: string;
    description: string;
    detail: string;
    fixes: string[];
}
export interface BranchInfo {
    name: BranchName;
    yoctoVersion: string;
    recommendedGccMax: number;
    supportedGcc: number[];
}
export declare const BRANCHES: Record<BranchName, BranchInfo>;
export declare const KNOWN_ISSUES: KnownIssue[];
//# sourceMappingURL=matrix.d.ts.map