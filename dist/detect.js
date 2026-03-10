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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectHostEnv = detectHostEnv;
const execa_1 = __importDefault(require("execa"));
const fs = __importStar(require("fs/promises"));
async function detectGcc() {
    try {
        const result = await (0, execa_1.default)('gcc', ['--version']);
        const output = result.stdout;
        // Match patterns like "gcc (Ubuntu 15.0.1-1ubuntu1) 15.0.1" or "gcc (GCC) 12.3.0"
        const match = output.match(/(\d+)\.(\d+)\.(\d+)/);
        if (match) {
            return {
                major: parseInt(match[1], 10),
                minor: parseInt(match[2], 10),
                version: `${match[1]}.${match[2]}.${match[3]}`,
            };
        }
        throw new Error('Could not parse GCC version from: ' + output);
    }
    catch (err) {
        if (err.code === 'ENOENT') {
            throw new Error('gcc not found. Please install GCC: sudo apt install gcc');
        }
        throw err;
    }
}
async function detectGlibc() {
    try {
        const result = await (0, execa_1.default)('ldd', ['--version']);
        const output = result.stdout;
        // Match "ldd (Ubuntu GLIBC 2.39-0ubuntu8.4) 2.39" or "ldd (GNU libc) 2.35"
        const match = output.match(/(\d+\.\d+)\s*$/m);
        if (match) {
            return match[1];
        }
        // Fallback: match any version-like pattern in first line
        const firstLine = output.split('\n')[0];
        const fallback = firstLine.match(/(\d+\.\d+)/);
        if (fallback)
            return fallback[1];
        return 'unknown';
    }
    catch {
        return 'unknown';
    }
}
async function detectDistro() {
    // Primary: /etc/os-release
    try {
        const content = await fs.readFile('/etc/os-release', 'utf-8');
        const nameMatch = content.match(/^NAME="?([^"\n]+)"?/m);
        const versionMatch = content.match(/^VERSION_ID="?([^"\n]+)"?/m);
        if (nameMatch) {
            return {
                distro: nameMatch[1].trim(),
                version: versionMatch ? versionMatch[1].trim() : 'unknown',
            };
        }
    }
    catch {
        // fall through to lsb_release
    }
    // Fallback: lsb_release -d
    try {
        const result = await (0, execa_1.default)('lsb_release', ['-d']);
        const output = result.stdout;
        const match = output.match(/Description:\s*(.+)/);
        if (match) {
            return { distro: match[1].trim(), version: 'unknown' };
        }
    }
    catch {
        // ignore
    }
    return { distro: 'unknown', version: 'unknown' };
}
async function detectHostEnv() {
    const [gcc, glibcVersion, distroInfo] = await Promise.all([
        detectGcc(),
        detectGlibc(),
        detectDistro(),
    ]);
    return {
        gccMajor: gcc.major,
        gccMinor: gcc.minor,
        gccVersion: gcc.version,
        glibcVersion,
        distro: distroInfo.distro,
        distroVersion: distroInfo.version,
    };
}
//# sourceMappingURL=detect.js.map