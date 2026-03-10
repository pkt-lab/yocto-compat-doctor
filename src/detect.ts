import execa from 'execa';
import * as fs from 'fs/promises';

export interface HostEnv {
  gccMajor: number;
  gccMinor: number;
  gccVersion: string;
  glibcVersion: string;
  distro: string;
  distroVersion: string;
}

async function detectGcc(): Promise<{ major: number; minor: number; version: string }> {
  try {
    const result = await execa('gcc', ['--version']);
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
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error('gcc not found. Please install GCC: sudo apt install gcc');
    }
    throw err;
  }
}

async function detectGlibc(): Promise<string> {
  try {
    const result = await execa('ldd', ['--version']);
    const output = result.stdout;
    // Match "ldd (Ubuntu GLIBC 2.39-0ubuntu8.4) 2.39" or "ldd (GNU libc) 2.35"
    const match = output.match(/(\d+\.\d+)\s*$/m);
    if (match) {
      return match[1];
    }
    // Fallback: match any version-like pattern in first line
    const firstLine = output.split('\n')[0];
    const fallback = firstLine.match(/(\d+\.\d+)/);
    if (fallback) return fallback[1];
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

async function detectDistro(): Promise<{ distro: string; version: string }> {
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
  } catch {
    // fall through to lsb_release
  }

  // Fallback: lsb_release -d
  try {
    const result = await execa('lsb_release', ['-d']);
    const output = result.stdout;
    const match = output.match(/Description:\s*(.+)/);
    if (match) {
      return { distro: match[1].trim(), version: 'unknown' };
    }
  } catch {
    // ignore
  }

  return { distro: 'unknown', version: 'unknown' };
}

export async function detectHostEnv(): Promise<HostEnv> {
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
