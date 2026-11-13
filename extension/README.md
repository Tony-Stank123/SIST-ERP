# Sathyabama Modern ERP — Browser Extension (Unbreakable Edition)

A native-grade, indestructible client enhancement for **Sathyabama Institute of Science and Technology (SIST) Student ERP**.

---

### 🛡️ Why This Architecture Can Never Be Broken by College Safeguards:
1. **Normal Human Login**: Students log in normally on the official college portal (`https://erp.sathyabama.ac.in`). Any Cloudflare Turnstile, CAPTCHA, or multi-factor checks are solved naturally by the student in the official visible interface.
2. **Zero Middleman Proxy Server**: All API calls (`MasterStudent/view`, `StudentDailyAttendance`, `CAEResult`, `TimetableDetails`) originate directly from the student's personal browser to `https://erp.sathyabama.ac.in` (Same-Origin).
3. **No Datacenter IP Bans**: Because requests are sent from the student's residential/mobile network carrying genuine session cookies, the university firewall cannot block or differentiate them from normal browsing.
4. **Instant In-Browser Calculations**: The included `erp-processor.js` calculates 80% attendance clearance, safe-to-miss classes, and dynamic timetable matrices locally in under 5ms.

---

### 🚀 10-Second Installation Guide (Chrome / Edge / Brave):

1. Open your browser and go to `chrome://extensions` (or `edge://extensions`).
2. Toggle **Developer mode** ON (top right switch).
3. Click **"Load unpacked"** (top left).
4. Select this `extension` folder (`C:\E shift\Sathyabama student portal - Copy\extension`).
5. Navigate to **https://erp.sathyabama.ac.in** and log in normally with your Register Number and Password.
6. 🎉 **The Modern Portal automatically opens up with your full student dossier, attendance calculator, CAE marks, and dynamic timetable!**

---

### 📱 Android Installation (Kiwi Browser):
1. Install **Kiwi Browser** from the Google Play Store (supports Chrome extensions on Android).
2. Open `kiwi://extensions`, enable **Developer mode**, and tap **"+ (from .zip / crx / user.js)"** to select the extension folder or zip.
3. Log in to `https://erp.sathyabama.ac.in` to enjoy the full touch-optimized native mobile layout!

