<div align="center">

<img src="https://raw.githubusercontent.com/KARIUMI/opencode/main/assets/banner.svg" width="100%" alt="OpenCode for Acode Banner" />

# OpenCode

Run the **OpenCode v2** web workspace inside **Acode** on Android using Acode's built-in Alpine Linux terminal, with live boot console, zero-login auth, and a token-lean default configuration.

[![Version](https://img.shields.io/badge/VERSION-0.1.1-f4f4f5?style=for-the-badge&labelColor=09090b)](https://github.com/KARIUMI/opencode/releases)
[![Platform](https://img.shields.io/badge/ACODE-ANDROID-e4e4e7?style=for-the-badge&labelColor=18181b)](#requirements)
[![Engine](https://img.shields.io/badge/OPENCODE-V2-e4e4e7?style=for-the-badge&labelColor=18181b)](#features)
[![License](https://img.shields.io/badge/LICENSE-MIT-a1a1aa?style=for-the-badge&labelColor=09090b)](./LICENSE)

[Features](#features) · [Architecture](#architecture) · [Installation](#installation) · [Configuration](#configuration) · [Troubleshooting](#troubleshooting)

</div>

## Overview

**OpenCode** (`com.kariumi.opco`) is an Acode plugin built strictly for Acode's integrated **Alpine Linux** environment. On first launch it installs the standalone OpenCode v2 binary (with an automatic `npm` fallback), generates a local password for seamless auth, writes a lean native v2 `opencode.jsonc`, and opens the workspace inside an Acode tab.

> [!IMPORTANT]
> **Initialize Acode Terminal first.** Open Acode's built-in Terminal at least once so Alpine Linux (`init-alpine.sh`) is set up before launching the plugin. Android restricts `AF_UNIX` socket paths to 108 bytes, so PTY and state files use short paths (`/tmp/oc_pty_<port>` and `/tmp/oc_st_<port>`).

## Features

- **100% Acode (Alpine):** zero external terminal apps required.
- **Standalone Installer:** installs the official OpenCode v2 `musl` binary with automatic `npm` fallback and version check.
- **Live Boot Console:** timestamped monochrome boot log with phase badges (`DEPS`, `INSTALL`, `BOOT`), progress bar, and ANSI stripping.
- **Auto-Auth & Fullscreen:** generates a cryptographic local password per install with zero login prompts.
- **Lean v2 Config:** initializes `~/.config/opencode/opencode.jsonc` with native compaction, `deny` rules, and scoped subagents.
- **Crisp Scaling:** uses native CSS `zoom` (`70%–150%`) with `transform-origin: 0 0` fallback and iframe reuse.

## Architecture

```text
Acode UI
  -> ServerManager
  -> AcodeBackend (sh -c)
  -> Alpine Linux proot
  -> opencode serve :4130
  -> Embedded WebView iframe
```

```text
opencode/
├── plugin.json
├── main.js
├── modules/
│   ├── config/index.js
│   ├── core/http-probe.js
│   ├── core/server-manager.js
│   ├── acode/backend.js
│   └── ui/
│       ├── index.js
│       └── side-button.js
├── styles/
└── assets/
    ├── banner.svg
    └── icon.svg
```

### Default Native v2 Config (`opencode.jsonc`)

Created **only if no config exists yet**, alongside an empty `~/.config/opencode/skills/` directory:

- **Compaction:** `auto: true`, `keep.tokens: 12000`, `buffer: "20%"`
- **Permissions:** `deny` rules for `rm -rf /*`, `git push --force*`, and `git reset --hard*`
- **MCP:** empty `mcp.servers` map ready for on-demand servers (`"disabled": true`)
- **Subagents:**
  - `scout` (`steps: 6`, read-only) — maps files and checks concisely
  - `debugger` (`steps: 8`) — 2-Strikes anti-loop rule before editing
  - `reviewer` (`steps: 6`, read-only) — checks diffs, logic bugs, and basic security

## Installation

1. Download `OpenCode-v0.1.1.zip` from [Releases](https://github.com/KARIUMI/opencode/releases).
2. Open **Acode -> Settings -> Plugins -> `+` -> LOCAL**.
3. Select `OpenCode-v0.1.1.zip`.
4. Tap the **OpenCode** side button and let the boot console finish setup.

### Requirements

- Acode (`minVersionCode: 290`)
- Acode built-in **Alpine Linux Terminal** initialized
- Internet connection for the first-time binary download

## Configuration

- **`acodePort`** (`4130`): local HTTP port for `opencode serve` on `127.0.0.1`.
- **`scale`** (`100`): Web UI zoom percentage (`70–150`). `100` disables scaling for sharpest rendering.
- **`hideHeaderLandscape`** (`true`): hides the top header bar in landscape orientation.

## Troubleshooting

- **`init-sandbox.sh: No such file or directory`**
  Open Acode's built-in **Terminal** once to initialize Alpine Linux, then tap **Retry**.
- **`opencode: not found` in interactive Terminal**
  The plugin adds `$HOME/.opencode/bin` automatically. In a manual shell, run:
  ```sh
  export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
  ```
- **Need startup logs?**
  Open the header menu (`⋮`) or tap **Copy Logs** on the error screen.
- **Background runs while screen is off**
  Set **Acode -> Battery -> Unrestricted** in Android Settings to avoid Doze pausing the session.

## License

Released under the [MIT License](./LICENSE). Crafted by [KARIUMI](https://github.com/KARIUMI).
