(function () {
  window.LPOpenCode = window.LPOpenCode || {};

  class UIManager {
    constructor(config, callbacks) {
      this.config = config;
      this.callbacks = callbacks || {};
      this.page = null;
      this.header = null;
      this.content = null;
      this.sideBtn = null;
      this.menuEl = null;
      this._onResize = null;
      this._consoleEl = null;
      this._consoleLogEl = null;
      this._consoleStatusEl = null;
      this._consoleBadgeEl = null;
      this._consoleBarEl = null;
      this._iframeEl = null;
      this._iframeUrl = null;
    }

    isHeaderHidden() {
      const hideLandscape = !!this.config.get('hideHeaderLandscape');
      const isLandscape = window.innerWidth > window.innerHeight;
      return hideLandscape && isLandscape;
    }

    applyLayout() {
      if (!this.page) return;
      const hidden = this.isHeaderHidden();
      if (this.header) {
        this.header.style.display = hidden ? 'none' : '';
      }
      const viewportHeight = hidden ? '100vh' : 'calc(100vh - 45px)';
      this.page.style.cssText = 'padding:0 !important;margin:0 !important;overflow:hidden;background:#0d0818;';
      this.page.body.style.cssText = `padding:0 !important;margin:0 !important;width:100%;overflow:hidden;display:flex;flex-direction:column;height:${viewportHeight};background:#0d0818;`;

      const iframe = this.content?.querySelector('iframe.opencode-iframe');
      if (iframe) {
        this._applyIframeScale(iframe, viewportHeight);
      }
    }

    _applyIframeScale(iframe, viewportHeight) {
      const scalePct = Math.min(150, Math.max(70, Number(this.config.get('scale')) || 100));
      iframe.style.top = '0';
      iframe.style.left = '0';
      iframe.style.border = 'none';
      if (scalePct === 100) {
        iframe.style.zoom = '';
        iframe.style.transform = 'none';
        iframe.style.transformOrigin = '0 0';
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        return;
      }
      const supportsZoom = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('zoom', '0.75');
      if (supportsZoom) {
        iframe.style.transform = 'none';
        iframe.style.transformOrigin = '0 0';
        iframe.style.zoom = `${scalePct}%`;
        iframe.style.width = '100%';
        iframe.style.height = '100%';
      } else {
        const zoom = scalePct / 100;
        iframe.style.zoom = '';
        iframe.style.transformOrigin = '0 0';
        iframe.style.width = `${100 / zoom}vw`;
        iframe.style.height = `calc(${viewportHeight} / ${zoom})`;
        iframe.style.transform = `scale(${zoom})`;
      }
    }

    init($page, baseUrl) {
      this.baseUrl = baseUrl || '';
      this.page = $page;
      this.page.settitle('OpenCode');

      this.header = this.page.header || this.page.querySelector('header');
      if (this.header) {
        this.header.style.background = 'linear-gradient(90deg, #160a2c 0%, #2e1065 100%)';
        this.header.style.color = '#f3e8ff';
        this.header.style.borderBottom = '1px solid rgba(192, 132, 252, 0.35)';
        const menuBtn = document.createElement('span');
        menuBtn.className = 'icon more_vert';
        menuBtn.style.cssText = 'display:flex;align-items:center;justify-content:center;width:44px;height:44px;cursor:pointer;position:relative;z-index:20;pointer-events:auto;';
        menuBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.toggleMenu();
        });
        this.header.appendChild(menuBtn);
      }

      this.content = document.createElement('div');
      this.content.className = 'opencode-container';
      this.content.style.cssText = 'width:100%;height:100%;overflow:hidden;position:relative;background:#0d0818;';
      this.applyLayout();
      this.page.body.appendChild(this.content);

      this._onResize = () => this.applyLayout();
      window.addEventListener('resize', this._onResize);
      window.addEventListener('orientationchange', this._onResize);

      this.sideBtn = window.LPOpenCode.createSideButton('OpenCode', () => this.openPage());
    }

    openPage() {
      if (this.page) this.page.show();
      this.applyLayout();
      if (this.callbacks.onOpen) this.callbacks.onOpen();
    }

    async _copyLogs() {
      const logs = this.callbacks.getLogs ? this.callbacks.getLogs() : '';
      if (!logs) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(logs);
        } else {
          const ta = document.createElement('textarea');
          ta.value = logs;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        window.toast && window.toast('Logs copiados');
      } catch {}
    }

    toggleMenu() {
      if (this.menuEl) {
        this.menuEl.remove();
        this.menuEl = null;
        return;
      }

      const menu = document.createElement('div');
      menu.style.cssText = [
        'position:fixed', 'top:48px', 'right:10px',
        'background:#1e1e24', 'color:#fff',
        'border:1px solid #333', 'border-radius:8px',
        'box-shadow:0 6px 20px rgba(0,0,0,0.45)',
        'z-index:10000', 'min-width:190px', 'overflow:hidden'
      ].join(';');

      const items = [
        { label: 'Start OpenCode', fn: () => this.callbacks.onStart && this.callbacks.onStart() },
        { label: 'Restart OpenCode', fn: () => this.callbacks.onRestart && this.callbacks.onRestart() },
        { label: 'Stop OpenCode', fn: () => this.callbacks.onStop && this.callbacks.onStop() },
        { label: 'Reinstall OpenCode', fn: () => this.callbacks.onReinstall && this.callbacks.onReinstall() },
        { label: 'Copy Logs', fn: () => this._copyLogs() }
      ];

      items.forEach((item) => {
        const row = document.createElement('div');
        row.textContent = item.label;
        row.style.cssText = 'padding:12px 16px;font-size:14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.06);';
        row.onclick = () => {
          menu.remove();
          this.menuEl = null;
          item.fn();
        };
        menu.appendChild(row);
      });

      document.body.appendChild(menu);
      this.menuEl = menu;

      setTimeout(() => {
        const close = () => {
          if (this.menuEl) {
            this.menuEl.remove();
            this.menuEl = null;
          }
          document.removeEventListener('click', close);
          document.removeEventListener('pointerdown', onOutside, true);
          window.removeEventListener('blur', close);
        };
        const onOutside = (e) => {
          if (this.menuEl && !this.menuEl.contains(e.target)) close();
        };
        document.addEventListener('click', close);
        document.addEventListener('pointerdown', onOutside, true);
        window.addEventListener('blur', close);
        const origHide = this.page.onhide;
        this.page.onhide = () => {
          close();
          if (typeof origHide === 'function') origHide();
        };
      }, 10);
    }

    clearContent() {
      if (!this.content) return;
      const iframes = this.content.querySelectorAll('iframe');
      iframes.forEach((iframe) => {
        try { iframe.src = 'about:blank'; } catch {}
        try { iframe.remove(); } catch {}
      });
      this.content.innerHTML = '';
      this._consoleEl = null;
      this._consoleLogEl = null;
      this._consoleStatusEl = null;
      this._consoleBadgeEl = null;
      this._consoleBarEl = null;
      this._iframeEl = null;
      this._iframeUrl = null;
    }

    _phaseFromText(text) {
      const t = String(text || '').toLowerCase();
      if (t.includes('dependencia')) return { label: 'DEPS', pct: 25 };
      if (t.includes('instalando opencode') || t.includes('fallback')) return { label: 'INSTALL', pct: 55 };
      if (t.includes('reiniciando') || t.includes('deteniendo')) return { label: 'STOP', pct: 20 };
      if (t.includes('iniciando') || t.includes('preparando')) return { label: 'BOOT', pct: 80 };
      if (t.includes('listo')) return { label: 'READY', pct: 100 };
      return { label: 'RUN', pct: 45 };
    }

    _ensureBootConsole() {
      if (this._consoleEl && this.content.contains(this._consoleEl)) return;
      this.clearContent();

      if (!document.getElementById('opencode-boot-anim')) {
        const st = document.createElement('style');
        st.id = 'opencode-boot-anim';
        st.textContent = `
          @keyframes ocPulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
          @keyframes ocBlink { 0%,49% { opacity: 1; } 50%,100% { opacity: 0; } }
        `;
        document.head.appendChild(st);
      }

      const wrap = document.createElement('div');
      wrap.style.cssText = [
        'display:flex', 'flex-direction:column', 'width:100%', 'height:100%',
        'padding:16px', 'box-sizing:border-box', 'gap:12px',
        'background:radial-gradient(circle at top, #1f103d 0%, #0d0818 65%)',
        'color:#f3e8ff', 'font-family:monospace'
      ].join(';');

      const card = document.createElement('div');
      card.style.cssText = [
        'display:flex', 'flex-direction:column', 'flex:1', 'min-height:0',
        'background:rgba(16, 10, 30, 0.95)',
        'border:1px solid rgba(192, 132, 252, 0.35)',
        'border-radius:12px', 'overflow:hidden',
        'box-shadow:0 12px 32px rgba(0,0,0,0.45)'
      ].join(';');

      const top = document.createElement('div');
      top.style.cssText = [
        'display:flex', 'align-items:center', 'justify-content:space-between',
        'padding:10px 14px',
        'background:linear-gradient(90deg, rgba(88,28,135,0.45), rgba(30,27,75,0.45))',
        'border-bottom:1px solid rgba(192, 132, 252, 0.22)'
      ].join(';');

      const left = document.createElement('div');
      left.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#e9d5ff;';
      const dot = document.createElement('span');
      dot.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#a855f7;box-shadow:0 0 10px #a855f7;animation:ocPulse 1.2s ease-in-out infinite;';
      const title = document.createElement('span');
      title.textContent = 'opencode // boot-console';
      left.appendChild(dot);
      left.appendChild(title);

      const badge = document.createElement('span');
      badge.textContent = 'INIT';
      badge.style.cssText = 'font-size:10px;font-weight:700;padding:3px 8px;border-radius:999px;background:rgba(168,85,247,0.2);border:1px solid rgba(192,132,252,0.45);color:#d8b4fe;letter-spacing:0.6px;';

      top.appendChild(left);
      top.appendChild(badge);

      const progressWrap = document.createElement('div');
      progressWrap.style.cssText = 'width:100%;height:3px;background:rgba(255,255,255,0.06);overflow:hidden;';
      const bar = document.createElement('div');
      bar.style.cssText = 'height:100%;width:15%;background:linear-gradient(90deg,#7c3aed,#c084fc);transition:width 350ms ease;';
      progressWrap.appendChild(bar);

      const logArea = document.createElement('div');
      logArea.style.cssText = [
        'flex:1', 'overflow-y:auto', 'padding:12px 14px',
        'font-size:11.5px', 'line-height:1.55',
        'white-space:pre-wrap', 'word-break:break-word',
        'color:#cbd5e1'
      ].join(';');

      const footer = document.createElement('div');
      footer.style.cssText = [
        'display:flex', 'align-items:center', 'justify-content:space-between',
        'padding:9px 14px', 'font-size:11.5px',
        'background:rgba(0,0,0,0.25)',
        'border-top:1px solid rgba(192, 132, 252, 0.16)',
        'color:#d8b4fe'
      ].join(';');

      const statusText = document.createElement('span');
      statusText.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      statusText.textContent = 'Inicializando...';

      const cursor = document.createElement('span');
      cursor.textContent = '▌';
      cursor.style.cssText = 'color:#c084fc;margin-left:8px;animation:ocBlink 0.9s steps(1) infinite;';

      footer.appendChild(statusText);
      footer.appendChild(cursor);

      card.appendChild(top);
      card.appendChild(progressWrap);
      card.appendChild(logArea);
      card.appendChild(footer);
      wrap.appendChild(card);

      this.content.appendChild(wrap);
      this._consoleEl = wrap;
      this._consoleLogEl = logArea;
      this._consoleStatusEl = statusText;
      this._consoleBadgeEl = badge;
      this._consoleBarEl = bar;
    }

    appendBootLine(rawLine) {
      if (!this._consoleLogEl) return;
      const line = String(rawLine || '').replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '').replace(/\[[0-9;]*m/g, '').trim();
      if (!line) return;

      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      const row = document.createElement('div');

      let color = '#cbd5e1';
      if (/^\[err\]|falló|error/i.test(line)) color = '#fca5a5';
      else if (/OK:|BIN=|listo|correctamente|installed/i.test(line)) color = '#86efac';
      else if (/^\[(install|reinstall|check|boot)\]/i.test(line)) color = '#d8b4fe';
      else if (/aviso|warning/i.test(line)) color = '#fde68a';

      const tsSpan = document.createElement('span');
      tsSpan.textContent = `[${ts}] `;
      tsSpan.style.color = '#64748b';

      const msgSpan = document.createElement('span');
      msgSpan.textContent = line;
      msgSpan.style.color = color;

      row.appendChild(tsSpan);
      row.appendChild(msgSpan);
      this._consoleLogEl.appendChild(row);

      while (this._consoleLogEl.childElementCount > 120) {
        this._consoleLogEl.removeChild(this._consoleLogEl.firstChild);
      }
      this._consoleLogEl.scrollTop = this._consoleLogEl.scrollHeight;
    }

    showSpinner(text) {
      this._ensureBootConsole();
      const msg = String(text || 'Cargando...');
      const phase = this._phaseFromText(msg);
      if (this._consoleStatusEl) this._consoleStatusEl.textContent = msg;
      if (this._consoleBadgeEl) this._consoleBadgeEl.textContent = phase.label;
      if (this._consoleBarEl) this._consoleBarEl.style.width = `${phase.pct}%`;
      this.appendBootLine(`> ${msg}`);
    }

    showError(message, logs) {
      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      this.clearContent();
      this.content.innerHTML = `
        <div style="display:flex;flex-direction:column;justify-content:center;width:100%;height:100%;padding:18px;gap:12px;background:#0d0818;color:#f3e8ff;box-sizing:border-box;font-family:monospace;">
          <div style="font-size:15px;font-weight:700;color:#fca5a5;">${esc(message)}</div>
          <pre style="flex:1;max-height:55vh;overflow:auto;background:#140b24;border:1px solid rgba(192,132,252,0.3);border-radius:10px;padding:12px;font-size:11.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word;color:#d8b4fe;margin:0;">${esc(logs || '')}</pre>
          <div style="display:flex;gap:10px;">
            <button id="lp-oc-retry" style="padding:10px 18px;border:1px solid #c084fc;border-radius:8px;background:linear-gradient(135deg,#7c3aed,#581c87);color:#fff;font-weight:700;font-size:13px;cursor:pointer;">Retry</button>
            <button id="lp-oc-copy" style="padding:10px 18px;border:1px solid rgba(192,132,252,0.45);border-radius:8px;background:#1e1433;color:#e9d5ff;font-weight:700;font-size:13px;cursor:pointer;">Copy Logs</button>
          </div>
        </div>
      `;
      const retry = this.content.querySelector('#lp-oc-retry');
      if (retry) retry.onclick = () => this.callbacks.onStart && this.callbacks.onStart();
      const copy = this.content.querySelector('#lp-oc-copy');
      if (copy) copy.onclick = () => this._copyLogs();
    }

    showWebUI(url) {
      this.applyLayout();
      if (this._iframeEl && this.content.contains(this._iframeEl) && this._iframeUrl === url) {
        return;
      }

      const hidden = this.isHeaderHidden();
      const viewportHeight = hidden ? '100vh' : 'calc(100vh - 45px)';
      const scalePct = Math.min(150, Math.max(70, Number(this.config.get('scale')) || 100));

      this.content.style.cssText = 'flex:1;width:100%;height:100%;overflow:hidden;position:relative;background:#0d0818;';
      this.clearContent();

      const iframe = document.createElement('iframe');
      iframe.className = 'opencode-iframe';
      iframe.src = url;
      iframe.style.position = 'absolute';
      this._applyIframeScale(iframe, viewportHeight);
      this.content.appendChild(iframe);
      this._iframeEl = iframe;
      this._iframeUrl = url;
    }

    destroy() {
      this.clearContent();
      if (this._onResize) {
        window.removeEventListener('resize', this._onResize);
        window.removeEventListener('orientationchange', this._onResize);
      }
      if (this.sideBtn && this.sideBtn.hide) this.sideBtn.hide();
      if (this.menuEl) this.menuEl.remove();
    }
  }

  window.LPOpenCode.UIManager = UIManager;
})();
