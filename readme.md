<div align="center">

<img src="./assets/banner.svg" width="100%" alt="OpenCode for Acode Banner" />

# OpenCode for Acode

Run the **OpenCode v2** web workspace inside **Acode** on Android using Acode's built-in Alpine Linux terminal, with live boot console, zero-login auth, and a token-lean default configuration.

[![Version](https://img.shields.io/badge/VERSION-0.1.0-7c3aed?style=for-the-badge)](https://github.com/KARIUMI/opencode/releases)
[![Platform](https://img.shields.io/badge/PLATFORM-ANDROID%20%2B%20ACODE-0ea5e9?style=for-the-badge)](#requirements)
[![Engine](https://img.shields.io/badge/ENGINE-OPENCODE%20V2-10b981?style=for-the-badge)](#features)
[![License](https://img.shields.io/badge/LICENSE-MIT-f59e0b?style=for-the-badge)](./LICENSE)

[Features](#features) · [Architecture](#architecture) · [Installation](#installation) · [Configuration](#configuration) · [Troubleshooting](#troubleshooting)

</div>

## Overview

**OpenCode** (`com.kariumi.opco`) is an Acode plugin built strictly for Acode's integrated **Alpine Linux** environment. On first launch it installs the standalone OpenCode v2 binary (with an automatic `npm` fallback), generates a cryptographic local password for seamless authentication, configures a lean native v2 `opencode.jsonc`, and opens the workspace right inside an Acode tab.

> [!IMPORTANT]
> **Initialize Acode Terminal first.** Open Acode's built-in Terminal at least once so Alpine Linux (`init-alpine.sh`) is set up before launching the plugin. Android also restricts `AF_UNIX` socket paths to 108 bytes, so OpenCode routes PTY and state directories to short paths (`/tmp/oc_pty_<port>` and `/tmp/oc_st_<port>`).

## Features

| Feature | Benefit |
| :--- | :--- |
| **100% Acode (Alpine)** | Zero external terminal apps required; runs inside Acode's built-in Alpine environment. |
| **Standalone Installer** | Installs the official OpenCode v2 binary (`musl`) with automatic `npm` fallback and version verification. |
| **Live Boot Console** | Shows timestamped, color-coded install and startup logs with phase badges and ANSI stripping. |
| **Auto-Auth & Fullscreen** | Generates a local password per install and opens the UI without manual login prompts. |
| **Lean v2 Config** | Initializes `~/.config/opencode/opencode.jsonc` with native compaction, safe `deny` rules, and scoped subagents. |
| **Crisp Scaling** | Uses native CSS `zoom` when scaling (`70%–150%`) with `transform-origin: 0 0` fallback and iframe reuse. |

## Architecture

```mermaid
flowchart LR
  A["Acode Plugin UI"] --> B["ServerManager"]
  B --> C["AcodeBackend (sh -c)"]
  C --> D["Alpine Linux proot"]
  D --> E["opencode serve :4130"]
  E --> F["Embedded WebView iframe"]
```

```text
opencode/
├── plugin.json                 # Acode manifest (v0.1.0)
├── main.js                     # Lifecycle & settings wiring
├── modules/
│   ├── config/index.js         # Settings manager
│   ├── core/http-probe.js      # Strict HTTP 2xx health probe
│   ├── core/server-manager.js  # Boot, auth & log streaming
│   ├── acode/backend.js        # Alpine installer & PTY setup
│   └── ui/
│       ├── index.js            # Boot console, menu & iframe
│       └── side-button.js      # Styled Acode side button
├── styles/                     # Plugin layout styles
└── assets/banner.svg           # Custom vector banner
```

### Default Native v2 Config (`opencode.jsonc`)

Created **only if no config exists yet**, alongside an empty `~/.config/opencode/skills/` directory:

- **Compaction:** `auto: true`, `keep.tokens: 12000`, `buffer: "20%"`
- **Permissions:** `deny` rules for `rm -rf /*`, `git push --force*`, and `git reset --hard*`
- **MCP:** empty `mcp.servers` map ready for on-demand servers (`"disabled": true`)
- **Subagents:**
  - `scout` (`steps: 6`, read-only) — maps files and checks without filling main context
  - `debugger` (`steps: 8`) — applies the 2-Strikes anti-loop rule before editing
  - `reviewer` (`steps: 6`, read-only) — checks diffs, logic bugs, and basic security

## Installation

### Option 1: GitHub Release ZIP (Recommended)

1. Download `OpenCode-v0.1.0.zip` from [Releases](https://github.com/KARIUMI/opencode/releases).
2. Open **Acode → Settings → Plugins → `+` → LOCAL**.
3. Select `OpenCode-v0.1.0.zip`.
4. Tap the **OpenCode** side button and let the live boot console finish setup.

### Requirements

- Acode (`minVersionCode: 290`)
- Acode built-in **Alpine Linux Terminal** initialized
- Active internet connection for first-time binary download

## Configuration

| Key | Default | Description |
| :--- | :--- | :--- |
| `acodePort` | `4130` | Local HTTP port for `opencode serve` on `127.0.0.1`. |
| `scale` | `100` | Web UI zoom percentage (`70–150`). `100` disables scaling for sharpest rendering. |
| `hideHeaderLandscape` | `true` | Hides the top header bar in landscape orientation. |

## Troubleshooting

- **`init-sandbox.sh: No such file or directory`**
  Open Acode's built-in **Terminal** once to finish initializing Alpine Linux, then tap **Retry**.
- **`opencode: not found` inside interactive Terminal**
  The plugin injects `$HOME/.opencode/bin` into `PATH` automatically when starting the server. In a manual shell, run:
  ```sh
  export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
  ```
- **Need full startup logs?**
  Open the three-dot menu (`⋮`) in the plugin header or tap **Copy Logs** on the error screen.
- **Background work while screen is off**
  Android Doze can pause background apps. Set **Acode → Battery → Unrestricted** in Android Settings for longer agent runs.

## License

Released under the [MIT License](./LICENSE). Crafted by [KARIUMI](https://github.com/KARIUMI).
