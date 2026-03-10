export interface HostEnv {
    gccMajor: number;
    gccMinor: number;
    gccVersion: string;
    glibcVersion: string;
    distro: string;
    distroVersion: string;
}
export declare function detectHostEnv(): Promise<HostEnv>;
//# sourceMappingURL=detect.d.ts.map