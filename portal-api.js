/**
 * Sathyabama Student Portal — API Client & Auth Manager
 *
 * Design:
 *   The browser never talks to the ERP directly. It sends the student's own
 *   Register Number + Password to this portal's own backend (/api/login), which
 *   authenticates against the official ERP as that student and returns only that
 *   student's own records. Passwords are never persisted anywhere in the browser
 *   (CWE-312 / OWASP A02); only the Register Number is optionally remembered for
 *   convenience, and only when the student ticks "Remember".
 */

const REMEMBERED_REG_KEY = 'sathy_remembered_regno';
const LEGACY_STORAGE_KEY = 'sathy_credentials_v2';
const TOKEN_KEY          = 'sathy_access_token';

const PortalAPI = {

  // ── Remembered Register Number (never the password) ───────────────────────
  saveRememberedRegNo(regNumber) {
    try {
      if (regNumber && typeof regNumber === 'string') {
        localStorage.setItem(REMEMBERED_REG_KEY, regNumber.trim());
      }
      localStorage.removeItem(LEGACY_STORAGE_KEY); // purge any legacy cleartext store
    } catch { /* storage blocked / private browsing */ }
  },

  getRememberedRegNo() {
    try {
      if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      return localStorage.getItem(REMEMBERED_REG_KEY) || null;
    } catch { return null; }
  },

  clearRememberedRegNo() {
    try {
      localStorage.removeItem(REMEMBERED_REG_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch { /* storage blocked */ }
  },

  getStoredCredentials() {
    const reg = this.getRememberedRegNo();
    return reg ? { regNumber: reg, password: '' } : null;
  },

  clearSession() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch { /* storage blocked */ }
  },

  clearCredentials() {
    this.clearSession();
  },

  // ── Login (via the portal's own backend proxy) ────────────────────────────
  async login(regNumber, password, remember) {
    const cleanReg  = String(regNumber || '').trim().toUpperCase();
    const cleanPass = String(password || '').trim();

    if (!cleanReg || !cleanPass) {
      throw new Error('Register Number and Password are required.');
    }

    let resp;
    try {
      resp = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ regNumber: cleanReg, password: cleanPass })
      });
    } catch {
      throw new Error('Could not reach the portal server. Check your connection and try again.');
    }

    const data = await resp.json().catch(() => null);

    if (!resp.ok || !data || data.success !== true) {
      // Surface the ERP/server's own message when there is one, otherwise a generic note.
      const msg = data?.message
        || (resp.status === 503
              ? 'The official ERP is currently not accepting sign-ins from the portal. Please try again later, or explore the portal in Demo Mode.'
              : 'Login failed. Please check your credentials and try again.');
      throw new Error(msg);
    }

    // Persist only the Register Number, and only if asked.
    if (remember) this.saveRememberedRegNo(cleanReg);
    else this.clearRememberedRegNo();

    try {
      if (data.token) sessionStorage.setItem(TOKEN_KEY, data.token);
    } catch { /* storage blocked */ }

    return data;
  }
};
