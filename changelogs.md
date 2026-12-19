# Changelog

## 0.1.1 (2026-12-19)

### What's Improved
- **Unified OpenCode monochrome palette (black / white / zinc):** updated the Acode side button (`side-button.js`), header bar, live boot console, error screen (`modules/ui/index.js`), stylesheets (`styles/*.css`), and README badges to match OpenCode's clean dark-and-light aesthetic.
- **Mobile Acode README layout:** switched `assets/banner.svg` to a raw GitHub URL so it renders inside Acode's plugin viewer, replaced raw Mermaid with a compact text flow, and converted wide tables into clean bullet lists to prevent horizontal clipping.

## 0.1.0 (2026-12-19)

Initial clean release of **OpenCode** (`com.kariumi.opco`) built 100% for Acode's integrated Alpine Linux environment.

### What's New
- **100% Acode Alpine backend** (`modules/acode/backend.js`) with standalone OpenCode v2 installer (`opencode.ai/v2/install`), Alpine dependency setup (`bash`, `curl`, `tar`, `ca-certificates`, `libstdc++`, `libgcc`), and automatic `npm install -g @opencode/cli` fallback.
- **Live boot console** (`modules/ui/index.js`) featuring phase badges (`DEPS`, `INSTALL`, `BOOT`, `STOP`), progress bar, timestamped logs, ANSI escape stripping, and animated cursor.
- **Native OpenCode v2 config bootstrap** creating `~/.config/opencode/opencode.jsonc` (only if absent) with `compaction` (`auto: true`, `keep.tokens: 12000`, `buffer: "20%"`), `deny` safety rules, empty `mcp.servers`, and 3 subagents (`scout`, `debugger`, `reviewer`), plus an empty `~/.config/opencode/skills/` directory.
- **One-tap diagnostics** with **Copy Logs** in both the header menu and error screen.

### What's Improved
- **Strict Alpine shell wrapping** (`alpineCmd()` via `sh -c '...'`) ensuring `init-alpine.sh` executes builtins and compound commands strictly inside Alpine.
- **Base64 config decoding** eliminating nested shell-quoting issues when writing `opencode.jsonc`.
- **Responsive scaling & iframe reuse** using native CSS `zoom` (with `transform-origin: 0 0` fallback) and `transform: none` at `100%`.

### What's Fixed
- Fixed `http-probe.js` so only HTTP `2xx` responses count as healthy.
- Fixed silent failures in `Executor.execute()` via `safeExec()` error/output capture.
- Fixed short PTY and state socket paths (`/tmp/oc_pty_<port>`, `/tmp/oc_st_<port>`) for Android's 108-byte `AF_UNIX` limit.
