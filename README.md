# yocto-compat-doctor

A CLI tool that checks whether your host GCC and glibc versions are compatible with a given Yocto Project BSP branch before you attempt a `bitbake` run.

## Why this exists

If you are running Ubuntu 25.04 (or any distro shipping GCC 15), trying to build Yocto Scarthgap will fail in multiple places — `unzip`, `m4`, and `binutils-cross` all break because GCC 15 defaults to C23 and removes historic GCC extensions and implicit function declarations. This is not obvious until you are already an hour into a build.

`yocto-compat-doctor` catches these problems in seconds before you waste hours debugging cryptic build errors.

## Install

### Global install via npm

```bash
npm install -g yocto-compat-doctor
yocto-compat-doctor --yocto-branch scarthgap
```

### One-off via npx

```bash
npx yocto-compat-doctor --yocto-branch scarthgap
```

### From source

```bash
git clone https://github.com/youruser/yocto-compat-doctor
cd yocto-compat-doctor
npm install
npm run build
./dist/index.js --yocto-branch scarthgap
```

## Usage

```
yocto-compat-doctor [options]

Options:
  -b, --yocto-branch <branch>  Yocto branch to check (dunfell|kirkstone|mickledore|nanbield|scarthgap)
  -j, --json                   Machine-readable JSON output
  -v, --verbose                Show full issue details and fix commands
  --list-branches              Print the compatibility matrix and exit
  -V, --version                Print version
  -h, --help                   Show help
```

### Examples

```bash
# Check compatibility for Scarthgap (Yocto 5.0)
yocto-compat-doctor --yocto-branch scarthgap

# Verbose output with full fix instructions
yocto-compat-doctor --yocto-branch scarthgap --verbose

# JSON output for scripting/CI
yocto-compat-doctor --yocto-branch kirkstone --json

# Print the full compatibility matrix
yocto-compat-doctor --list-branches

# Auto-detect branch from current Yocto project directory
cd /path/to/yocto-project
yocto-compat-doctor
```

## Compatibility Matrix

| Branch     | Yocto | Max Tested GCC | Supported GCC Versions |
|------------|-------|----------------|------------------------|
| dunfell    | 3.1   | GCC 10         | 7, 8, 9, 10            |
| kirkstone  | 4.0   | GCC 12         | 9, 10, 11, 12          |
| mickledore | 4.2   | GCC 13         | 10, 11, 12, 13         |
| nanbield   | 4.3   | GCC 13         | 11, 12, 13             |
| scarthgap  | 5.0   | GCC 14         | 11, 12, 13, 14         |

## Known Issues Database

| ID                         | Branch     | GCC Trigger | Severity | Recipe          | Description                                          |
|----------------------------|------------|-------------|----------|-----------------|------------------------------------------------------|
| scarthgap-gcc15-unzip      | scarthgap  | >= 15       | FAIL     | unzip           | Implicit function declarations, C99 §6.5.1 removed  |
| scarthgap-gcc15-m4         | scarthgap  | >= 15       | FAIL     | m4              | gets() conflict — C23 removes gets()                 |
| scarthgap-gcc15-binutils   | scarthgap  | >= 15       | FAIL     | binutils-cross  | Deprecated GNU C extensions fail in C23 mode         |
| kirkstone-gcc13-recipes    | kirkstone  | >= 13       | WARN     | unzip, m4, etc. | Stricter C99 enforcement breaks older host tools     |
| mickledore-gcc14-unzip     | mickledore | >= 14       | FAIL     | unzip           | Implicit decl warnings promoted to errors in GCC 14  |
| mickledore-gcc14-m4        | mickledore | >= 14       | FAIL     | m4              | gets() removal causes compile errors                 |
| dunfell-gcc11-recipes      | dunfell    | >= 11       | WARN     | various         | GCC 11+ strict defaults may break Dunfell recipes    |

## CI Usage

Use `--json` for CI pipelines to get machine-readable results and script off the exit code:

```yaml
# GitHub Actions example
- name: Check Yocto host compatibility
  run: |
    npx yocto-compat-doctor --yocto-branch scarthgap --json | tee compat-report.json
    EXIT=$?
    if [ $EXIT -eq 2 ]; then
      echo "Host GCC is incompatible with Scarthgap. See compat-report.json."
      exit 1
    fi
```

Exit codes:
- `0` — pass (no known issues)
- `1` — warnings (potential issues, build may work)
- `2` — failures (known breakage, apply fixes before building)

## Fix: Downgrading GCC on Ubuntu

If your host GCC is too new, install and switch to an older version:

```bash
# Example: switch to GCC 14 on Ubuntu 25.04 for Scarthgap
sudo apt install gcc-14 g++-14
sudo update-alternatives --install /usr/bin/gcc gcc /usr/bin/gcc-14 14 \
  --slave /usr/bin/g++ g++ /usr/bin/g++-14

# Verify
gcc --version
```

## Fix: Docker Isolation

The cleanest fix for any host GCC mismatch is to use a Docker container that ships the right GCC:

```bash
# For Scarthgap / Kirkstone on Ubuntu 22.04 base
docker run --rm -it -v "$(pwd)":/workspace ubuntu:22.04

# For Dunfell on Ubuntu 20.04 base
docker run --rm -it -v "$(pwd)":/workspace ubuntu:20.04
```

## Contributing

Issues and PRs welcome. To add a new known issue, add an entry to the `KNOWN_ISSUES` array in `src/matrix.ts`.
