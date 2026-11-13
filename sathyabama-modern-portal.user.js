// ==UserScript==
// @name         Sathyabama Modern Student Portal (Unbreakable)
// @namespace    https://sathyabama.ac.in/
// @version      9.0.0
// @description  Unbreakable modern student portal for Sathyabama Institute of Science and Technology. Seamlessly opens when you log in normally on the official ERP.
// @author       Sathyabama Students
// @match        https://erp.sathyabama.ac.in/*
// @match        https://erp2.sathyabama.ac.in/*
// @match        http://erp.sathyabama.ac.in/*
// @match        http://erp2.sathyabama.ac.in/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  console.log('⚡ [Sathyabama Modern Portal Userscript v9.0] Active and monitoring session...');

  // 1. Dependency Injector
  function injectDependencies() {
    const head = document.head || document.documentElement;

    if (!document.getElementById('sathy-fonts')) {
      const fontLink = document.createElement('link');
      fontLink.id = 'sathy-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap';
      head.appendChild(fontLink);
    }

    if (!document.getElementById('sathy-styles')) {
      const styleLink = document.createElement('link');
      styleLink.id = 'sathy-styles';
      styleLink.rel = 'stylesheet';
      styleLink.href = 'https://sathyabama-student-portal.vercel.app/styles.css';
      head.appendChild(styleLink);
    }
  }
  injectDependencies();

  // 2. Intercept Login in Page
  function broadcastAuth(token, studentId, regNumber, rawPayload) {
    if (!token) return;
    try {
      sessionStorage.setItem('sathy_access_token', token);
    } catch (_) {}

    window.dispatchEvent(new CustomEvent('SATHY_ERP_AUTHENTICATED', {
      detail: { token, studentId, regNumber, rawPayload }
    }));
  }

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
            if (token) broadcastAuth(token, studentId, regNumber, data);
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return response;
  };

  function checkExistingSession() {
    try {
      const savedToken = sessionStorage.getItem('sathy_access_token');
      if (savedToken) {
        broadcastAuth(savedToken, null, null, null);
        return;
      }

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

  window.addEventListener('SATHY_ERP_AUTHENTICATED', (e) => {
    const detail = e.detail || {};
    if (detail.token) {
      console.log('⚡ Sathyabama authentication detected! Modern Portal is active.');
      // Launch overlay or sync
      if (!document.getElementById('sathy-launch-btn')) {
        const launchBtn = document.createElement('button');
        launchBtn.id = 'sathy-launch-btn';
        launchBtn.innerHTML = '⚡ Open Modern Portal';
        launchBtn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999999;background:#2563eb;color:#fff;padding:10px 18px;border-radius:24px;border:1px solid rgba(255,255,255,0.2);box-shadow:0 4px 16px rgba(0,0,0,0.4);font-weight:600;font-size:13px;cursor:pointer;';
        launchBtn.onclick = () => {
          const targetUrl = 'http://localhost:3000/#token=' + encodeURIComponent(detail.token);
          window.open(targetUrl, '_blank');
        };
        document.body.appendChild(launchBtn);
      }
    }
  });

})();

