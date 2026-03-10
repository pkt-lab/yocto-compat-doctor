export type BranchName = 'kirkstone' | 'scarthgap' | 'mickledore' | 'nanbield' | 'dunfell';

export interface KnownIssue {
  id: string;
  branch: BranchName;
  gccMinMajor: number;  // issue appears at this GCC major and above
  severity: 'warn' | 'fail';
  recipe: string;
  description: string;
  detail: string;
  fixes: string[];
}

export interface BranchInfo {
  name: BranchName;
  yoctoVersion: string;
  recommendedGccMax: number;  // highest GCC major that's known-good
  supportedGcc: number[];     // list of known-good GCC major versions
}

export const BRANCHES: Record<BranchName, BranchInfo> = {
  dunfell: { name: 'dunfell', yoctoVersion: '3.1', recommendedGccMax: 10, supportedGcc: [7, 8, 9, 10] },
  kirkstone: { name: 'kirkstone', yoctoVersion: '4.0', recommendedGccMax: 12, supportedGcc: [9, 10, 11, 12] },
  mickledore: { name: 'mickledore', yoctoVersion: '4.2', recommendedGccMax: 13, supportedGcc: [10, 11, 12, 13] },
  nanbield: { name: 'nanbield', yoctoVersion: '4.3', recommendedGccMax: 13, supportedGcc: [11, 12, 13] },
  scarthgap: { name: 'scarthgap', yoctoVersion: '5.0', recommendedGccMax: 14, supportedGcc: [11, 12, 13, 14] },
};

export const KNOWN_ISSUES: KnownIssue[] = [
  {
    id: 'scarthgap-gcc15-unzip',
    branch: 'scarthgap',
    gccMinMajor: 15,
    severity: 'fail',
    recipe: 'unzip',
    description: 'unzip fails to compile with GCC 15 (implicit function declarations)',
    detail: 'GCC 15 removed support for implicit function declarations (C99 §6.5.1). unzip uses undeclared POSIX functions.',
    fixes: [
      'sudo apt install gcc-14 g++-14',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-14 14',
      'sudo update-alternatives --install /usr/bin/g++ g++ /usr/bin/g++-14 14',
      'Or use Docker: docker run --rm -v $(pwd):/workspace ubuntu:22.04',
    ],
  },
  {
    id: 'scarthgap-gcc15-m4',
    branch: 'scarthgap',
    gccMinMajor: 15,
    severity: 'fail',
    recipe: 'm4',
    description: 'm4 fails with GCC 15 (conflicting type for gets)',
    detail: 'GCC 15 changed default C standard to C23 where gets() is removed. m4 includes it via stdio.h compat.',
    fixes: [
      'sudo apt install gcc-14 g++-14',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-14 14',
      'Or use Docker: docker run --rm -v $(pwd):/workspace ubuntu:22.04',
    ],
  },
  {
    id: 'scarthgap-gcc15-binutils',
    branch: 'scarthgap',
    gccMinMajor: 15,
    severity: 'fail',
    recipe: 'binutils-cross',
    description: 'binutils cross-compile fails with GCC 15',
    detail: 'binutils uses deprecated GNU C extensions removed or errored in GCC 15 C23 mode.',
    fixes: [
      'sudo apt install gcc-14 g++-14',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-14 14',
      'Or add to local.conf: HOSTTOOLS_NONFATAL += "gcc-14"',
    ],
  },
  {
    id: 'kirkstone-gcc13-recipes',
    branch: 'kirkstone',
    gccMinMajor: 13,
    severity: 'warn',
    recipe: 'various (unzip, m4, texinfo)',
    description: 'Several host tools may fail with GCC 13+ due to C99 changes',
    detail: 'GCC 13 enables stricter C compliance. Some older recipes use deprecated implicit int return types.',
    fixes: [
      'sudo apt install gcc-12 g++-12',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-12 12',
      'Or use Docker: docker run --rm -v $(pwd):/workspace ubuntu:20.04',
    ],
  },
  {
    id: 'mickledore-gcc14-unzip',
    branch: 'mickledore',
    gccMinMajor: 14,
    severity: 'fail',
    recipe: 'unzip',
    description: 'unzip fails with GCC 14+ (implicit function declarations)',
    detail: 'GCC 14 promotes implicit function declaration warnings to errors by default.',
    fixes: [
      'sudo apt install gcc-13 g++-13',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-13 13',
      'Or use Docker: docker run --rm -v $(pwd):/workspace ubuntu:22.04',
    ],
  },
  {
    id: 'mickledore-gcc14-m4',
    branch: 'mickledore',
    gccMinMajor: 14,
    severity: 'fail',
    recipe: 'm4',
    description: 'm4 fails with GCC 14+ (gets() declaration conflict)',
    detail: 'GCC 14 treats gets() as removed in C standard mode, causing compile errors in m4.',
    fixes: [
      'sudo apt install gcc-13 g++-13',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-13 13',
    ],
  },
  {
    id: 'dunfell-gcc11-recipes',
    branch: 'dunfell',
    gccMinMajor: 11,
    severity: 'warn',
    recipe: 'various older recipes',
    description: 'Dunfell recipes may have issues with GCC 11+ strict C standard enforcement',
    detail: 'Dunfell (3.1) targets older GCC. GCC 11+ defaults may break some recipes.',
    fixes: [
      'sudo apt install gcc-10 g++-10',
      'sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-10 10',
      'Use Docker: docker run --rm -v $(pwd):/workspace ubuntu:20.04',
    ],
  },
];
