(function () {
  window.LPOpenCode = window.LPOpenCode || {};

  function isHealthyStatus(status) {
    return typeof status === 'number' && status >= 200 && status < 300;
  }

  function httpProbe(url, method = 'GET', body = null, timeoutMs = 1500) {
    const http = window.cordova?.plugin?.http;
    if (http) {
      return new Promise((resolve) => {
        let done = false;
        const finish = (v) => { if (!done) { done = true; resolve(v); } };
        const timer = setTimeout(() => finish({ ok: false, status: 0, text: 'timeout' }), timeoutMs);
        try {
          const opts = { method, timeout: Math.max(1, timeoutMs / 1000), headers: {} };
          if (body !== null && body !== undefined) {
            opts.serializer = 'json';
            opts.data = typeof body === 'string' ? JSON.parse(body) : body;
            opts.headers['Content-Type'] = 'application/json';
          }
          http.sendRequest(
            url,
            opts,
            (res) => {
              clearTimeout(timer);
              const status = Number(res?.status || 0);
              const data = res?.data;
              const text = typeof data === 'string' ? data : JSON.stringify(data || '');
              finish({ ok: isHealthyStatus(status), status, text, data });
            },
            (err) => {
              clearTimeout(timer);
              const status = typeof err?.status === 'number' ? err.status : 0;
              const errText = typeof err?.error === 'string' ? err.error : JSON.stringify(err?.error || '');
              finish({ ok: false, status, text: errText, error: err });
            }
          );
        } catch (e) {
          clearTimeout(timer);
          finish({ ok: false, status: 0, text: String(e?.message || e) });
        }
      });
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch {} }, timeoutMs);
    const opts = { method, signal: ctrl ? ctrl.signal : undefined };
    if (body !== null && body !== undefined) {
      opts.headers = { 'Content-Type': 'application/json' };
      opts.body = typeof body === 'string' ? body : JSON.stringify(body);
    }
    return fetch(url, opts)
      .then(async (r) => {
        clearTimeout(timer);
        let text = '';
        try { text = await r.text(); } catch {}
        return { ok: isHealthyStatus(r.status), status: r.status, text };
      })
      .catch((e) => {
        clearTimeout(timer);
        return { ok: false, status: 0, text: String(e?.message || e) };
      });
  }

  window.LPOpenCode.httpProbe = httpProbe;
})();
