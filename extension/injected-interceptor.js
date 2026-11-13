/**
 * Sathyabama Student Portal — In-Page Auth Interceptor
 * Injected into the page context to monitor legitimate human login completions.
 * Zero captcha bypassing, zero spoofing — listens for the genuine human auth token.
 */

(function () {
  'use strict';

  function broadcastAuth(token, studentId, regNumber, rawPayload) {
    if (!token) return;
    try {
      sessionStorage.setItem('sathy_access_token', token);
    } catch (_) {}

    window.dispatchEvent(new CustomEvent('SATHY_ERP_AUTHENTICATED', {
      detail: {
        token,
        studentId: studentId || null,
        regNumber: regNumber || null,
        rawPayload: rawPayload || null
      }
    }));
  }

  // 1. Intercept Native window.fetch
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
      if (url.includes('MasterStudent/login') || url.includes('MasterStudent/logint') || url.includes('MasterStudent/login1')) {
        const clone = response.clone();
        clone.json().then(data => {
          if (data && (data.status === true || data.status === 'true')) {
            const loginObj = data.responseData?.login || data.login || data.responseData || {};
            const token = loginObj.accessToken || data.responseData?.accessToken || data.accessToken || '';
            const studentId = loginObj.StudentId || data.responseData?.StudentId || 0;
            const regNumber = loginObj.RegisterNumber || data.responseData?.RegisterNumber || '';
            if (token) {
              broadcastAuth(token, studentId, regNumber, data);
            }
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return response;
  };

  // 2. Intercept Native XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._url = url;
    return origOpen.apply(this, [method, url, ...rest]);
  };

  XMLHttpRequest.prototype.send = function (body) {
    this.addEventListener('load', function () {
      try {
        if (this._url && (this._url.includes('MasterStudent/login') || this._url.includes('MasterStudent/logint'))) {
          const data = JSON.parse(this.responseText);
          if (data && (data.status === true || data.status === 'true')) {
            const loginObj = data.responseData?.login || data.login || data.responseData || {};
            const token = loginObj.accessToken || data.responseData?.accessToken || data.accessToken || '';
            const studentId = loginObj.StudentId || data.responseData?.StudentId || 0;
            const regNumber = loginObj.RegisterNumber || data.responseData?.RegisterNumber || '';
            if (token) {
              broadcastAuth(token, studentId, regNumber, data);
            }
          }
        }
      } catch (_) {}
    });
    return origSend.apply(this, arguments);
  };

  // 3. Scan existing session on boot
  function checkExistingSession() {
    try {
      const savedToken = sessionStorage.getItem('sathy_access_token');
      if (savedToken) {
        broadcastAuth(savedToken, null, null, null);
        return;
      }

      // Check all sessionStorage and localStorage keys for an accessToken
      for (const storage of [sessionStorage, localStorage]) {
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          const val = storage.getItem(key);
          if (!val) continue;
          if (key.toLowerCase().includes('token') && val.length > 20 && !val.startsWith('{')) {
            broadcastAuth(val, null, null, null);
            return;
          }
          if (val.includes('accessToken')) {
            try {
              const parsed = JSON.parse(val);
              const tok = parsed.accessToken || parsed.responseData?.accessToken || parsed.responseData?.login?.accessToken;
              const sid = parsed.StudentId || parsed.responseData?.StudentId || parsed.responseData?.login?.StudentId;
              const reg = parsed.RegisterNumber || parsed.responseData?.RegisterNumber || parsed.responseData?.login?.RegisterNumber;
              if (tok) {
                broadcastAuth(tok, sid, reg, parsed);
                return;
              }
            } catch (_) {}
          }
        }
      }
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkExistingSession);
  } else {
    checkExistingSession();
  }

  // Periodic safety check in case token is set asynchronously after page load
  let checks = 0;
  const interval = setInterval(() => {
    checks++;
    checkExistingSession();
    if (checks > 10) clearInterval(interval);
  }, 1000);

})();

