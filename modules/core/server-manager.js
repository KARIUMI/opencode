(function () {
  window.LPOpenCode = window.LPOpenCode || {};

  class ServerManager {
    constructor(config) {
      this.config = config;
      this.host = '127.0.0.1';
      this.password = null;
      this.logs = [];
      this.lastStartedPort = null;
      this.acode = new window.LPOpenCode.AcodeBackend(this);
    }

    getPort() {
      const p = Number(this.config.get('acodePort'));
      return Number.isFinite(p) && p > 0 && p <= 65535 ? p : 4130;
    }

    setPort(port) {
      const p = Number(port);
      if (!Number.isFinite(p) || p <= 0 || p > 65535) {
        throw new Error('Puerto inválido: ' + port);
      }
      this.config.set('acodePort', p);
      return p;
    }

    getBaseUrl(port) {
      const p = Number(port) || this.getPort();
      return `http://${this.host}:${p}`;
    }

    generatePassword() {
      let saved = this.config.get('serverPassword');
      if (saved && typeof saved === 'string' && saved.length >= 16) {
        this.password = saved;
        return saved;
      }
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      saved = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      this.config.set('serverPassword', saved);
      this.password = saved;
      return saved;
    }

    getAuthenticatedUrl() {
      const base = this.getBaseUrl();
      const pass = this.password || this.config.get('serverPassword');
      if (!pass) return base;
      const raw = `opencode:${pass}`;
      const token = btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `${base}/?auth_token=${token}`;
    }

    appendLog(line) {
      const clean = String(line || '').trim();
      if (!clean) return;
      if (clean.startsWith('proot warning:')) return;
      this.logs.push(clean);
      if (typeof this.onLog === 'function') { try { this.onLog(clean); } catch {} }
      if (this.logs.length > 100) this.logs.shift();
    }

    getLogsText() {
      return this.logs.join('\n');
    }

    httpProbe(url, method = 'GET', body = null, timeoutMs = 1500) {
      return window.LPOpenCode.httpProbe(url, method, body, timeoutMs);
    }

    async checkHealth(port) {
      const base = this.getBaseUrl(port);
      const r = await this.httpProbe(`${base}/global/health`, 'GET', null, 1500);
      return !!r.ok;
    }

    async ensureInstalled(onProgress) {
      return await this.acode.ensureInstalled(onProgress);
    }

    async reinstall(onProgress) {
      this.logs = [];
      return await this.acode.reinstall(onProgress);
    }

    async stopAllKnownPorts() {
      const ports = [this.getPort()];
      if (this.lastStartedPort) ports.push(this.lastStartedPort);
      const unique = [...new Set(ports.filter(Boolean))];
      for (const p of unique) {
        try { await this.acode.stop(p); } catch {}
      }
      this.lastStartedPort = null;
    }

    async start(onProgress) {
      this.logs = [];
      const port = this.getPort();
      this.password = this.generatePassword();

      this.appendLog(`Iniciando OpenCode (Acode :${port})`);
      if (onProgress) onProgress('Preparando entorno Acode...');

      await this.stopAllKnownPorts();
      await new Promise((r) => setTimeout(r, 350));

      await this.ensureInstalled(onProgress);
      await this.acode.start(port, this.password, onProgress);
      this.lastStartedPort = port;

      const t0 = Date.now();
      while (Date.now() - t0 < 30000) {
        if (await this.checkHealth(port)) {
          this.appendLog(`Servidor listo en ${this.getBaseUrl(port)}`);
          return true;
        }
        await new Promise((r) => setTimeout(r, 800));
      }
      throw new Error(
        `OpenCode no respondió en 30s en ${this.getBaseUrl(port)}.\n${this.getLogsText()}`
      );
    }

    async stop() {
      await this.stopAllKnownPorts();
      this.appendLog('Servidor OpenCode detenido.');
    }
  }

  window.LPOpenCode.ServerManager = ServerManager;
})();
