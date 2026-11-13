/**
 * Sathyabama Student Portal — Content Script
 * Seamlessly mounts the modern portal interface over the official ERP session.
 * 100% immune to datacenter IP blocks, CAPTCHA, and university proxy changes.
 */

(function () {
  'use strict';

  let modernOverlay = null;
  let togglePill = null;
  let isModernVisible = true;
  let currentToken = null;

  // 1. Inject Fonts and Tailwind CSS
  function injectDependencies() {
    const head = document.head || document.documentElement;

    // Google Fonts
    if (!document.getElementById('sathy-fonts')) {
      const fontLink = document.createElement('link');
      fontLink.id = 'sathy-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap';
      head.appendChild(fontLink);
    }

    // Tailwind CSS Play CDN
    if (!document.getElementById('sathy-tailwind')) {
      const twScript = document.createElement('script');
      twScript.id = 'sathy-tailwind';
      twScript.src = 'https://cdn.tailwindcss.com';
      head.appendChild(twScript);
    }

    // Injected in-page auth interceptor
    if (!document.getElementById('sathy-auth-interceptor')) {
      const interceptor = document.createElement('script');
      interceptor.id = 'sathy-auth-interceptor';
      interceptor.src = chrome.runtime.getURL('injected-interceptor.js');
      head.appendChild(interceptor);
    }
  }

  injectDependencies();

  // 2. Build the Modern Portal DOM Template
  function createModernPortalDOM() {
    if (document.getElementById('sathyabama-modern-overlay')) {
      return document.getElementById('sathyabama-modern-overlay');
    }

    const overlay = document.createElement('div');
    overlay.id = 'sathyabama-modern-overlay';
    overlay.className = 'bg-[#0f131c] text-[#dfe2ee] min-h-screen flex flex-col justify-between relative selection:bg-blue-600 selection:text-white overflow-x-hidden';

    overlay.innerHTML = `
      <!-- WebThreads Animated Background Shader Canvas -->
      <div id="canvasContainer" class="fixed inset-0 pointer-events-none z-0 overflow-hidden" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; height: 100lvh;">
        <canvas id="threads-canvas" class="absolute inset-0 w-full h-full" style="width: 100%; height: 100%; object-fit: cover;"></canvas>
        <div class="absolute inset-0 bg-[#0f131c]/30"></div>
      </div>

      <!-- Global Header Bar -->
      <header class="relative z-20 w-full glass-nav px-4 md:px-8 py-2.5 sm:py-4">
        <div class="max-w-7xl mx-auto flex items-center justify-between">
          <!-- University Branding -->
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <span class="material-symbols-outlined text-xl">school</span>
            </div>
            <div class="flex flex-col">
              <span class="font-headline text-lg font-bold text-white leading-none tracking-tight">SATHYABAMA</span>
              <span class="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-0.5">Institute of Science and Technology</span>
            </div>
          </div>

          <!-- Quick Controls -->
          <div class="flex items-center gap-2">
            <span class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Official ERP Active</span>
            </span>
            <button id="headerToggleClassicBtn" class="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-medium border border-white/10 transition-colors flex items-center gap-1">
              <span class="material-symbols-outlined text-sm">visibility</span>
              <span>Classic ERP</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Container -->
      <main class="relative z-10 flex-1 flex flex-col items-center justify-center w-full px-4 md:px-8 py-6 sm:py-8">
        
        <!-- Loading State Card -->
        <div id="modernLoadingCard" class="glass-card rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div class="w-12 h-12 border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto"></div>
          <div>
            <h3 class="text-lg font-bold text-white tracking-tight">Syncing Academic Dossier</h3>
            <p class="text-xs text-gray-400 mt-1">Directly loading student records, attendance, CAE marks & timetable from official session...</p>
          </div>
        </div>

        <!-- Hidden dummy login section for app.js compatibility -->
        <div id="loginSection" class="hidden">
          <input type="hidden" id="regNumber" value="" />
          <input type="hidden" id="password" value="" />
          <input type="checkbox" id="rememberMe" class="hidden" />
          <button id="submitBtn" class="hidden"></button>
          <div id="statusMessage" class="hidden"></div>
        </div>

        <!-- DASHBOARD SECTION -->
        <section id="dashboardSection" class="w-full max-w-7xl hidden my-auto space-y-4 sm:space-y-6 pb-6">
          
          <!-- Desktop Student Header Bar -->
          <div class="hidden md:flex glass-card rounded-2xl p-6 items-center justify-between gap-4">
            <div class="flex items-center gap-4 text-left">
              <div id="avatarInitials" class="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-lg flex items-center justify-center">
                --
              </div>
              <div>
                <h2 id="headerStudentName" class="text-xl font-bold text-white tracking-tight">--</h2>
                <div class="flex flex-wrap items-center justify-start gap-2 text-xs text-gray-400 mt-0.5">
                  <span id="headerRegNo" class="font-semibold">--</span>
                  <span>•</span>
                  <span id="headerBranch">--</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <button id="overlaySignOutBtn" class="px-4 py-2 rounded-xl text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1.5 transition-all">
                <span class="material-symbols-outlined text-sm">logout</span>
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <!-- Mobile Compact Top App Bar -->
          <div class="md:hidden glass-card rounded-xl p-3 px-4 flex items-center justify-between gap-3 border border-white/10">
            <div class="flex items-center gap-3 min-w-0">
              <div id="mobileAvatarInitials" class="w-9 h-9 rounded-lg bg-blue-600/25 border border-blue-500/30 text-blue-300 font-bold text-sm flex items-center justify-center flex-shrink-0">
                --
              </div>
              <div class="min-w-0">
                <h2 id="mobileHeaderStudentName" class="text-sm font-bold text-white tracking-tight truncate leading-tight">--</h2>
                <div class="flex items-center gap-1.5 text-[11px] text-gray-400 mt-0.5">
                  <span id="mobileHeaderRegNo" class="font-mono text-gray-300">--</span>
                  <span>•</span>
                  <span id="mobileHeaderBranch" class="truncate text-gray-400">--</span>
                </div>
              </div>
            </div>
            <button id="mobileOverlaySignOutBtn" class="p-2 rounded-lg bg-red-500/10 active:bg-red-500/25 text-red-400 border border-red-500/20 flex items-center justify-center transition-all flex-shrink-0" title="Sign Out">
              <span class="material-symbols-outlined text-base">logout</span>
            </button>
          </div>

          <!-- Desktop Navigation Bar Tabs -->
          <div class="hidden md:flex glass-card p-1.5 sm:p-2 rounded-2xl items-center gap-1.5 sm:gap-2 overflow-x-auto custom-scrollbar whitespace-nowrap">
            <button id="tab-btn-profile" onclick="setTab('profile')"
                    class="px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-blue-600 text-white shadow-lg shadow-blue-500/25 flex items-center gap-1.5 sm:gap-2 transition-all flex-shrink-0">
              <span class="material-symbols-outlined text-base sm:text-lg">person</span>
              <span>Student Profile</span>
            </button>
            <button id="tab-btn-attendance" onclick="setTab('attendance')"
                    class="px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 sm:gap-2 transition-all flex-shrink-0">
              <span class="material-symbols-outlined text-base sm:text-lg">fact_check</span>
              <span>Attendance Tracker</span>
            </button>
            <button id="tab-btn-cae" onclick="setTab('cae')"
                    class="px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 sm:gap-2 transition-all flex-shrink-0">
              <span class="material-symbols-outlined text-base sm:text-lg">grade</span>
              <span>CAE & Exam Results</span>
            </button>
            <button id="tab-btn-timetable" onclick="setTab('timetable')"
                    class="px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5 sm:gap-2 transition-all flex-shrink-0">
              <span class="material-symbols-outlined text-base sm:text-lg">calendar_month</span>
              <span>Class Timetable</span>
            </button>
          </div>

          <!-- Tab View Content Host -->
          <div id="dashboardTabContent"></div>
        </section>

      </main>

      <!-- Footer -->
      <footer id="portalFooter" class="relative z-10 w-full py-4 text-center text-xs text-gray-600 border-t border-white/5">
        Sathyabama Institute of Science and Technology • Modern Portal Mode
      </footer>

      <!-- Native Mobile Bottom Navigation Bar -->
      <nav id="mobileBottomNav" class="hidden mobile-bottom-nav items-center justify-around px-2 py-1">
        <button id="mobile-tab-btn-profile" onclick="setTab('profile')" class="mobile-nav-btn active">
          <div class="nav-icon-wrapper">
            <span class="material-symbols-outlined text-xl">person</span>
          </div>
          <span class="mt-0.5">Profile</span>
        </button>
        <button id="mobile-tab-btn-attendance" onclick="setTab('attendance')" class="mobile-nav-btn">
          <div class="nav-icon-wrapper">
            <span class="material-symbols-outlined text-xl">fact_check</span>
          </div>
          <span class="mt-0.5">Attendance</span>
        </button>
        <button id="mobile-tab-btn-cae" onclick="setTab('cae')" class="mobile-nav-btn">
          <div class="nav-icon-wrapper">
            <span class="material-symbols-outlined text-xl">grade</span>
          </div>
          <span class="mt-0.5">CAE Marks</span>
        </button>
        <button id="mobile-tab-btn-timetable" onclick="setTab('timetable')" class="mobile-nav-btn">
          <div class="nav-icon-wrapper">
            <span class="material-symbols-outlined text-xl">calendar_month</span>
          </div>
          <span class="mt-0.5">Timetable</span>
        </button>
      </nav>
    `;

    document.body.appendChild(overlay);

    // Create persistent floating pill
    if (!document.getElementById('sathyabama-modern-toggle-pill')) {
      const pill = document.createElement('button');
      pill.id = 'sathyabama-modern-toggle-pill';
      pill.innerHTML = `<span>⚡</span><span>Modern Portal</span>`;
      pill.addEventListener('click', toggleView);
      document.body.appendChild(pill);
      togglePill = pill;
    }

    // Attach Event Handlers
    document.getElementById('headerToggleClassicBtn')?.addEventListener('click', toggleView);
    document.getElementById('overlaySignOutBtn')?.addEventListener('click', handleSignOutFromOverlay);
    document.getElementById('mobileOverlaySignOutBtn')?.addEventListener('click', handleSignOutFromOverlay);

    return overlay;
  }

  function toggleView() {
    isModernVisible = !isModernVisible;
    if (modernOverlay) {
      modernOverlay.style.display = isModernVisible ? 'flex' : 'none';
    }
    if (togglePill) {
      togglePill.innerHTML = isModernVisible
        ? `<span>⚡</span><span>Classic ERP</span>`
        : `<span>⚡</span><span>Modern Portal</span>`;
    }
  }

  function handleSignOutFromOverlay() {
    try {
      sessionStorage.removeItem('sathy_access_token');
      localStorage.removeItem('sathy_access_token');
    } catch (_) {}
    if (modernOverlay) modernOverlay.remove();
    if (togglePill) togglePill.remove();
    // Redirect to official logout
    window.location.href = '/login';
  }

  // 3. Mount Modern Interface with Genuine User Session
  async function launchModernPortal(token, studentId, regNumber) {
    if (!token) return;
    currentToken = token;

    if (!document.body) {
      document.addEventListener('DOMContentLoaded', () => launchModernPortal(token, studentId, regNumber));
      return;
    }

    modernOverlay = createModernPortalDOM();
    modernOverlay.style.display = 'flex';
    isModernVisible = true;

    try {
      if (typeof initWebThreads === 'function') {
        initWebThreads();
      }

      console.log('[ModernExtension] Fetching dossier directly on official domain...');
      const payload = await PortalAPI.loginWithSession(token, studentId, regNumber);

      appState.user = payload.student;
      appState.data = payload.data;
      appState.calendarMonth = null;
      appState.calendarYear = null;

      document.getElementById('modernLoadingCard')?.classList.add('hidden');
      document.getElementById('dashboardSection')?.classList.remove('hidden');
      document.getElementById('mobileBottomNav')?.classList.remove('hidden');
      document.body.classList.add('dashboard-active');

      if (typeof renderHeader === 'function') renderHeader();
      if (typeof setTab === 'function') setTab('profile');

    } catch (err) {
      console.error('[ModernExtension] Error activating modern portal:', err);
      const loadingCard = document.getElementById('modernLoadingCard');
      if (loadingCard) {
        loadingCard.innerHTML = `
          <div class="text-amber-400 text-3xl mb-2">⚠️</div>
          <h3 class="text-base font-bold text-white">Could not load academic dossier</h3>
          <p class="text-xs text-gray-400 mt-1">${err.message || 'Session expired. Please log in again.'}</p>
          <button onclick="window.location.reload()" class="mt-4 px-4 py-2 bg-blue-600 rounded-xl text-xs font-semibold text-white">
            Reload Page
          </button>
        `;
      }
    }
  }

  // 4. Listen for Genuine Human Authentication Event
  window.addEventListener('SATHY_ERP_AUTHENTICATED', (e) => {
    const detail = e.detail || {};
    if (detail.token) {
      console.log('⚡ Sathyabama human login detected! Launching unbreakable modern portal...');
      launchModernPortal(detail.token, detail.studentId, detail.regNumber);
    }
  });

  // Message listener from extension popup
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'toggleView') {
        toggleView();
        sendResponse({ success: true, isModernVisible });
      }
    });
  }

})();

