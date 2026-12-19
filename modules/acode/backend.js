(function () {
  window.LPOpenCode = window.LPOpenCode || {};

  const PATH_PREFIX = 'export PATH="$HOME/.opencode/bin:$HOME/.local/bin:/usr/local/bin:$PATH"';

  function formatErr(err) {
    if (!err) return 'Error desconocido';
    if (typeof err === 'string') return err;
    if (err.message) return String(err.message);
    try { return JSON.stringify(err); } catch { return String(err); }
  }

  // init-alpine.sh usa `exec "$@"`, así que todo script con builtins (export, ;, |, if)
  // debe ejecutarse mediante `/bin/sh -c '...'` para mantenerse dentro de Alpine.
  function alpineCmd(script) {
    const escaped = String(script).replace(/'/g, "'\\''");
    return `sh -c '${escaped}'`;
  }

  class AcodeBackend {
    constructor(server) {
      this.server = server;
      this.name = 'acode';
      this.bgUuid = null;
    }

    async safeExec(script, logOutput = false) {
      const wrapped = alpineCmd(script);
      try {
        const out = await Executor.execute(wrapped, true);
        const text = String(out || '').trim();
        if (logOutput && text) {
          text.split('\n').forEach((line) => this.server.appendLog(line));
        }
        return { ok: true, text, errText: '' };
      } catch (err) {
        const errText = formatErr(err).trim();
        if (logOutput && errText) {
          errText.split('\n').forEach((line) => this.server.appendLog(`[err] ${line}`));
        }
        return { ok: false, text: '', errText };
      }
    }

    async exec(script, logOutput = false) {
      const r = await this.safeExec(script, logOutput);
      if (!r.ok) {
        throw new Error(r.errText || `Falló comando: ${script.slice(0, 80)}`);
      }
      return r.text;
    }

    async _checkBinary() {
      const r = await this.safeExec(
        `${PATH_PREFIX}; BIN=$(command -v opencode 2>/dev/null || true); if [ -n "$BIN" ]; then echo "BIN=$BIN"; "$BIN" --version 2>&1 || true; else echo "BIN_MISSING"; fi`,
        false
      );
      if (r.ok && r.text.includes('BIN=') && !r.text.includes('BIN_MISSING')) {
        r.text.split('\n').forEach((l) => this.server.appendLog(l));
        return true;
      }
      if (!r.ok) {
        this.server.appendLog(`[check] Error buscando opencode: ${r.errText}`);
      } else {
        this.server.appendLog('[check] opencode aún no está instalado en PATH.');
      }
      return false;
    }

    async _installDeps(onProgress) {
      if (onProgress) onProgress('Preparando dependencias de Alpine...');
      this.server.appendLog('[install] Verificando bash, curl, tar, ca-certificates, libstdc++, libgcc...');
      const r = await this.safeExec(
        'apk update 2>&1 | tail -n 5; apk add --no-cache bash curl tar ca-certificates libstdc++ libgcc 2>&1 | tail -n 15',
        true
      );
      if (!r.ok) {
        this.server.appendLog(`[install] Aviso: apk add terminó con error (${r.errText || 'sin detalle'}). Continuando...`);
      }
    }

    async _installStandalone(onProgress) {
      if (onProgress) onProgress('Instalando OpenCode (binario standalone)...');
      this.server.appendLog('[install] Ejecutando instalador oficial OpenCode v2...');
      const r = await this.safeExec(
        `${PATH_PREFIX}; if ! command -v curl >/dev/null 2>&1; then echo "FALTA_CURL"; exit 1; fi; if ! command -v bash >/dev/null 2>&1; then echo "FALTA_BASH"; exit 1; fi; curl -fsSL https://opencode.ai/v2/install | bash 2>&1 | tail -n 25`,
        true
      );
      if (!r.ok) {
        this.server.appendLog(`[install] Standalone falló: ${r.errText || 'sin detalle'}`);
      }
      return await this._checkBinary();
    }

    async _installViaNpm(onProgress) {
      if (onProgress) onProgress('Fallback: instalando OpenCode con npm...');
      this.server.appendLog('[install] Fallback npm: verificando nodejs, npm, git y @opencode/cli...');
      await this.safeExec('apk add --no-cache nodejs npm git 2>&1 | tail -n 10', true);
      const r = await this.safeExec(
        `${PATH_PREFIX}; if ! command -v npm >/dev/null 2>&1; then echo "FALTA_NPM"; exit 1; fi; npm install -g --no-audit --no-fund @opencode/cli 2>&1 | tail -n 25`,
        true
      );
      if (!r.ok) {
        this.server.appendLog(`[install] npm falló: ${r.errText || 'sin detalle'}`);
      }
      return await this._checkBinary();
    }

    async ensureInstalled(onProgress) {
      if (await this._checkBinary()) {
        return true;
      }

      await this._installDeps(onProgress);

      if (await this._installStandalone(onProgress)) {
        this.server.appendLog('[install] OpenCode instalado correctamente (standalone).');
        return true;
      }

      if (await this._installViaNpm(onProgress)) {
        this.server.appendLog('[install] OpenCode instalado correctamente (npm).');
        return true;
      }

      throw new Error(
        'No se pudo instalar OpenCode en Acode. Revisa los logs arriba.'
      );
    }

    async reinstall(onProgress) {
      await this._installDeps(onProgress);
      this.server.appendLog('[reinstall] Limpiando instalación previa...');
      await this.safeExec('rm -f "$HOME/.opencode/bin/opencode" 2>/dev/null || true; npm uninstall -g @opencode/cli 2>/dev/null || true', false);

      if (await this._installStandalone(onProgress)) {
        this.server.appendLog('[reinstall] OpenCode reinstalado correctamente (standalone).');
        return true;
      }

      if (await this._installViaNpm(onProgress)) {
        this.server.appendLog('[reinstall] OpenCode reinstalado correctamente (npm).');
        return true;
      }

      throw new Error('Falló la reinstalación de OpenCode en Acode. Revisa los logs arriba.');
    }

    async stop(port) {
      const p = Number(port) || this.server.getPort();
      if (this.bgUuid && typeof Executor !== 'undefined' && Executor.BackgroundExecutor) {
        try { await Executor.BackgroundExecutor.stop(this.bgUuid); } catch {}
      }
      const sockDir = `/tmp/oc_pty_${p}`;
      const stateDir = `/tmp/oc_st_${p}`;
      await this.safeExec(
        `pkill -9 -f "[o]pencode serve.*--port ${p}" 2>/dev/null || true; rm -rf "${sockDir}" "${stateDir}"`,
        false
      );
      this.bgUuid = null;
    }

    async start(port, password, onProgress) {
      const p = Number(port) || this.server.getPort();
      await this.stop(p);

      const sockDir = `/tmp/oc_pty_${p}`;
      const stateDir = `/tmp/oc_st_${p}`;
      const cfgB64 = 'ewogICIkc2NoZW1hIjogImh0dHBzOi8vb3BlbmNvZGUuYWkvY29uZmlnLmpzb24iLAogICJjb21wYWN0aW9uIjogewogICAgImF1dG8iOiB0cnVlLAogICAgImtlZXAiOiB7CiAgICAgICJ0b2tlbnMiOiAxMjAwMAogICAgfSwKICAgICJidWZmZXIiOiAiMjAlIgogIH0sCiAgInBlcm1pc3Npb25zIjogWwogICAgewogICAgICAiYWN0aW9uIjogImJhc2giLAogICAgICAicmVzb3VyY2UiOiAicm0gLXJmIC8qIiwKICAgICAgImVmZmVjdCI6ICJkZW55IgogICAgfSwKICAgIHsKICAgICAgImFjdGlvbiI6ICJiYXNoIiwKICAgICAgInJlc291cmNlIjogImdpdCBwdXNoIC0tZm9yY2UqIiwKICAgICAgImVmZmVjdCI6ICJkZW55IgogICAgfSwKICAgIHsKICAgICAgImFjdGlvbiI6ICJiYXNoIiwKICAgICAgInJlc291cmNlIjogImdpdCByZXNldCAtLWhhcmQqIiwKICAgICAgImVmZmVjdCI6ICJkZW55IgogICAgfQogIF0sCiAgIm1jcCI6IHsKICAgICJzZXJ2ZXJzIjoge30KICB9LAogICJhZ2VudHMiOiB7CiAgICAic2NvdXQiOiB7CiAgICAgICJkZXNjcmlwdGlvbiI6ICJFeHBsb3JhZG9yIGRlIHNvbG8gbGVjdHVyYSBwYXJhIG1hcGVhciBhcmNoaXZvcyB5IHRlc3RzIHNpbiBsbGVuYXIgZWwgY29udGV4dG8gcHJpbmNpcGFsIiwKICAgICAgIm1vZGUiOiAic3ViYWdlbnQiLAogICAgICAic3RlcHMiOiA2LAogICAgICAic3lzdGVtIjogIkV4cGxvcmEgeSBkZXZ1ZWx2ZSBzb2xvIHVuIHJlc3VtZW4gZGUgbWF4IDEwIGxpbmVhczogYXJjaGl2b3MgY2xhdmUsIGhhbGxhemdvIHkgY29tYW5kbyBkZSB2ZXJpZmljYWNpb24uIE5vIGVkaXRlcyBhcmNoaXZvcy4iLAogICAgICAicGVybWlzc2lvbnMiOiBbCiAgICAgICAgewogICAgICAgICAgImFjdGlvbiI6ICJlZGl0IiwKICAgICAgICAgICJyZXNvdXJjZSI6ICIqIiwKICAgICAgICAgICJlZmZlY3QiOiAiZGVueSIKICAgICAgICB9CiAgICAgIF0KICAgIH0sCiAgICAiZGVidWdnZXIiOiB7CiAgICAgICJkZXNjcmlwdGlvbiI6ICJEaWFnbm9zdGljbyBjb24gbGltaXRlIDItU3RyaWtlcyBhbnRpLWJ1Y2xlIGFudGVzIGRlIGVkaXRhciIsCiAgICAgICJtb2RlIjogInN1YmFnZW50IiwKICAgICAgInN0ZXBzIjogOCwKICAgICAgInN5c3RlbSI6ICJSZWdsYSAyLVN0cmlrZXM6IG51bmNhIHJlcGl0YXMgZWwgbWlzbW8gaW50ZW50byBzaSBmYWxsYSBpZ3VhbCBkb3MgdmVjZXMuIFRyYXMgMiBmYWxsb3MsIGVzY3JpYmUgMyBsaW5lYXMgKGludGVudG8sIGVycm9yLCBzaWd1aWVudGUgaGlwb3Rlc2lzKSB5IGRldGVudGUuIgogICAgfSwKICAgICJyZXZpZXdlciI6IHsKICAgICAgImRlc2NyaXB0aW9uIjogIlJldmlzb3IgZW4gZnJpbyBkZSBzb2xvIGxlY3R1cmEgcGFyYSB2YWxpZGFyIGRpZmZzLCBidWdzIGxvZ2ljb3MgeSBzZWd1cmlkYWQgYmFzaWNhIiwKICAgICAgIm1vZGUiOiAic3ViYWdlbnQiLAogICAgICAic3RlcHMiOiA2LAogICAgICAic3lzdGVtIjogIlJldmlzYSBjYW1iaW9zIHNpbiBlZGl0YXIgYXJjaGl2b3MuIEJ1c2NhOiBidWdzIGxvZ2ljb3MsIGVmZWN0b3Mgc2VjdW5kYXJpb3MsIGNyZWRlbmNpYWxlcy90b2tlbnMgZXhwdWVzdG9zIHkgdGVzdHMgZmFsdGFudGVzLiBSZXBvcnRhIGVuIG9yZGVuIGRlIHNldmVyaWRhZCBlbiBtYXggMTIgbGluZWFzLiIsCiAgICAgICJwZXJtaXNzaW9ucyI6IFsKICAgICAgICB7CiAgICAgICAgICAiYWN0aW9uIjogImVkaXQiLAogICAgICAgICAgInJlc291cmNlIjogIioiLAogICAgICAgICAgImVmZmVjdCI6ICJkZW55IgogICAgICAgIH0KICAgICAgXQogICAgfQogIH0KfQo=';
      const prep = await this.safeExec(
        `mkdir -p "${sockDir}" "${stateDir}" "$HOME/.config/opencode/skills" && if [ ! -f "$HOME/.config/opencode/opencode.jsonc" ] && [ ! -f "$HOME/.config/opencode/opencode.json" ]; then echo "${cfgB64}" | base64 -d > "$HOME/.config/opencode/opencode.jsonc" && echo "[config] opencode.jsonc v2 creado"; fi`,
        true
      );
      if (!prep.ok) this.server.appendLog(`[config] Aviso preparando carpetas/config: ${prep.errText}`);
      await new Promise((r) => setTimeout(r, 300));

      const safePassword = String(password || '').replace(/'/g, "'\\''");
      const cmd = alpineCmd(
        `${PATH_PREFIX}; exec env XDG_RUNTIME_DIR="${sockDir}" XDG_STATE_HOME="${stateDir}" OPENCODE_PTY_SOCKET_DIR="${sockDir}" TMPDIR="/tmp" OPENCODE_SERVER_PASSWORD='${safePassword}' opencode serve --port ${p} --hostname ${this.server.host} --cors https://localhost`
      );

      if (onProgress) onProgress('Iniciando OpenCode en Acode...');
      this.bgUuid = await Executor.BackgroundExecutor.start(
        cmd,
        (stream, data) => {
          if (stream === 'stdout' || stream === 'stderr') {
            String(data)
              .split('\n')
              .forEach((l) => this.server.appendLog(l));
          }
        },
        true
      );
    }
  }

  window.LPOpenCode.AcodeBackend = AcodeBackend;
})();
