# Changelog

## 1.1.7 (2026-12-19)
- **Fix creación de `opencode.jsonc`, `skills/` y `/tmp/oc_pty_<port>`:** reemplaza el `printf` con comillas anidadas (que rompía el escape dentro de `sh -c`) por decodificación `base64 -d` sin comillas conflictivas y con log visible.
- **Consola limpia:** elimina códigos de color ANSI (`[0;2m`, `[0m`) en la consola de arranque en vivo.

## 1.1.6 (2026-12-19)
- Añadido subagente **`reviewer`** (revisor en frío, solo lectura, `steps: 6`) para validar diffs, bugs lógicos y seguridad básica antes de cerrar tareas.
- Añadidas reglas `permissions` con `deny` para acciones irreversibles (`rm -rf /*`, `git push --force*`, `git reset --hard*`).
- Mantiene `skills/` vacía, `compaction` v2 (`keep.tokens: 12000`, `buffer: "20%"`), `scout` (`steps: 6`) y `debugger` (`steps: 8`, `2-Strikes`).

## 1.1.0 (2026-12-18)
- Renombrado a **OpenCode** (mantiene ID `com.kariumi.opco` para actualización limpia).
- Eliminado por completo el soporte y archivos de Termux/AXS (`modules/termux/backend.js`, `docs/AXS_SETUP.md`, `installSelectBoxCoordGuard()`).
- **Fix de instalación en Acode (Alpine):**
  - Instala dependencias base (`bash curl tar ca-certificates libstdc++ libgcc`).
  - Usa instalador oficial standalone de OpenCode v2 (`https://opencode.ai/v2/install`) con fallback limpio `npm install -g --no-audit --no-fund @opencode/cli` (eliminado flag inválido `--allow-scripts`).
  - Busca binario en `$HOME/.opencode/bin`, `$HOME/.local/bin` y `/usr/local/bin`.
  - Verifica `opencode --version` tras instalar y registra toda la salida en logs.
- **Fix `http-probe.js`:** solo códigos HTTP `2xx` cuentan como servidor sano.
- **Fix sockets PTY en Acode:** aplica rutas cortas `/tmp/oc_pty_<port>` y `/tmp/oc_st_<port>`.
- **UI:** botón **Copy Logs** en menú y pantalla de error, escape seguro en spinner.
- Campo opcional `Imiuk Core URL` en ajustes para preparar la integración con `imiuk-core`.
