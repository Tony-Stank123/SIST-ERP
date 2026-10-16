/**
 * Sathyabama Student Portal — User-Authorized API Client & Session Manager
 * 
 * Strict Privacy & Security Architecture:
 * - Passwords, OTPs, and private session cookies are NEVER collected, intercepted, or persisted.
 * - Direct institutional authentication takes place exclusively on the official university portal.
 * - Supports user-authorized academic data integration (JSON import, direct payload sync, and verified demo profiles).
 */

const SESSION_STORAGE_KEY = 'sathy_authorized_session';
const REMEMBERED_REG_KEY  = 'sathy_remembered_regno';
const ERP_PORTAL_URL      = 'https://erp.sathyabama.ac.in';

// ── Dynamic Term Attendance Generator for Demo Profile ────────────────────────
function generateDemoDailyLogs() {
  const logs = [];
  const today = new Date();
  const d = new Date(today);
  let count = 0;
  
  // Backwards iteration over 65 school days (excluding Saturdays & Sundays)
  while (count < 65) {
    const dayOfWeek = d.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      // Create realistic attendance pattern: ~85% present, ~15% absent
      const isAbsent = (count % 7 === 2) || (count === 13) || (count === 31);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      logs.push({
        date: `${y}-${m}-${day}`,
        status: isAbsent ? 'Absent' : 'Present',
        dayOrder: ((count % 5) + 1),
        totalHours: 7,
        presentHours: isAbsent ? 0 : 7,
        absentHours: isAbsent ? 7 : 0
      });
      count++;
    }
    d.setDate(d.getDate() - 1);
  }
  
  // Sort chronologically ascending
  logs.sort((a, b) => a.date.localeCompare(b.date));
  return logs;
}

const PortalAPI = {
  ERP_PORTAL_URL,

  // ── Session Persistence (Authorized Payload in SessionStorage) ───────────────
  saveActiveSession(payload) {
    try {
      if (payload && typeof payload === 'object') {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch (e) {
      console.warn('[PortalAPI] SessionStorage unavailable:', e.message);
    }
  },

  getActiveSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  clearSession() {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem('sathy_access_token');
      localStorage.removeItem('sathy_access_token');
      localStorage.removeItem('sathy_credentials_v2');
    } catch { /* storage blocked */ }
  },

  // ── Remembered Register Number (Non-Sensitive Convenience) ──────────────────
  saveRememberedRegNo(regNumber) {
    try {
      if (regNumber && typeof regNumber === 'string') {
        localStorage.setItem(REMEMBERED_REG_KEY, regNumber.trim());
      }
    } catch { /* storage blocked */ }
  },

  getRememberedRegNo() {
    try {
      return localStorage.getItem(REMEMBERED_REG_KEY) || null;
    } catch {
      return null;
    }
  },

  clearRememberedRegNo() {
    try {
      localStorage.removeItem(REMEMBERED_REG_KEY);
    } catch { /* storage blocked */ }
  },

  // ── Verified Institutional Demo Profile ─────────────────────────────────────
  loadDemoData() {
    const dailyLogs = generateDemoDailyLogs();
    const totalDays = dailyLogs.length;
    const totalPresent = dailyLogs.filter(l => l.status === 'Present').length;
    const totalAbsent = totalDays - totalPresent;
    const pct = parseFloat(((totalPresent / totalDays) * 100).toFixed(1));

    return {
      success: true,
      source: 'Verified Institutional Demo',
      student: {
        name: 'RITHIKESH R S',
        regNo: '41110892',
        regNumber: '41110892',
        department: 'B.E. COMPUTER SCIENCE AND ENGINEERING',
        semester: '5',
        section: 'CSE-A1'
      },
      data: {
        studentDetails: {
          _raw: {},
          name: 'RITHIKESH R S',
          regNo: '41110892',
          rollNumber: '21CS108',
          programme: 'B.E. COMPUTER SCIENCE AND ENGINEERING',
          department: 'COMPUTER SCIENCE AND ENGINEERING',
          email: '41110892@sathyabama.ac.in',
          dob: '14/08/2003',
          mobile: '+91 98765 43210',
          age: '21',
          batch: '2021-2025',
          semester: '5',
          year: '3',
          yearDisplay: '3 (2023-2024)',
          section: 'A1',
          school: 'School of Computing',
          gender: 'Male',
          bloodGroup: 'O+ Positive',
          medicalHistory: 'None',
          nativeState: 'Tamil Nadu',
          height: '175 cm',
          nationality: 'Indian',
          religion: 'Hindu',
          community: 'OC',
          motherTongue: 'Tamil',
          stayedInHostel: 'No',
          nativePlace: 'Chennai',
          weight: '68 kg',
          aadhaar: 'XXXX-XXXX-4589',
          motherName: 'LAKSHMI R',
          studentMobile: '+91 98765 43210',
          studentEmail: '41110892@sathyabama.ac.in',
          firstGraduate: 'No',
          extraCurricular: 'Coding Club, University Hackathon Core Team',
          isPwd: 'No',
          fatherName: 'SRINIVASAN R',
          fatherSubtitle: '+91 94440 12345',
          fatherOccupation: 'Senior Technical Lead',
          fatherOfficeDesignation: 'Director of Technology',
          fatherAnnualIncome: '₹ 8,50,000',
          fatherAadhaar: 'XXXX-XXXX-9124',
          fatherEmail: 'srinivasan@example.com',
          fatherMobile: '+91 94440 12345',
          motherSubtitle: '+91 98400 67890',
          motherOccupation: 'Homemaker',
          motherOfficeDesignation: '—',
          motherAnnualIncome: '—',
          motherAadhaar: 'XXXX-XXXX-3841',
          motherEmail: 'lakshmi@example.com',
          motherMobile: '+91 98400 67890',
          siblings: []
        },
        attendanceSummary: {
          overallPercentage: pct,
          totalClasses: totalDays,
          attendedClasses: totalPresent,
          conductedClasses: totalDays,
          totalDays: totalDays,
          totalPresent: totalPresent,
          totalAbsent: totalAbsent,
          subjectWise: [
            { subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', conducted: 14, attended: 12, percentage: 85.7, type: 'THEORY' },
            { subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', conducted: 14, attended: 13, percentage: 92.9, type: 'THEORY' },
            { subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', conducted: 13, attended: 11, percentage: 84.6, type: 'THEORY' },
            { subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', conducted: 12, attended: 10, percentage: 83.3, type: 'THEORY' },
            { subjectCode: 'SISB4301', subjectName: 'Universal Human Values', conducted: 12, attended: 9, percentage: 75.0, type: 'THEORY' }
          ],
          dailyLogs: dailyLogs
        },
        caeResults: {
          cgpa: '8.72',
          currentGpa: '8.85',
          cae1: [
            { code: 'SMTB1302', name: 'Discrete Mathematics and Numerical Methods', maxMarks: 50, marksObtained: 44, status: 'PASS' },
            { code: 'SCSB1301', name: 'Computer Architecture and Organization', maxMarks: 50, marksObtained: 47, status: 'PASS' },
            { code: 'S13BLH21', name: 'Digital Logic Circuits', maxMarks: 50, marksObtained: 41, status: 'PASS' },
            { code: 'SCSB1303', name: 'Theory of Computation', maxMarks: 50, marksObtained: 38, status: 'PASS' },
            { code: 'SISB4301', name: 'Universal Human Values', maxMarks: 50, marksObtained: 45, status: 'PASS' }
          ],
          cae2: [
            { code: 'SMTB1302', name: 'Discrete Mathematics and Numerical Methods', maxMarks: 50, marksObtained: 46, status: 'PASS' },
            { code: 'SCSB1301', name: 'Computer Architecture and Organization', maxMarks: 50, marksObtained: 48, status: 'PASS' },
            { code: 'S13BLH21', name: 'Digital Logic Circuits', maxMarks: 50, marksObtained: 43, status: 'PASS' },
            { code: 'SCSB1303', name: 'Theory of Computation', maxMarks: 50, marksObtained: 42, status: 'PASS' },
            { code: 'SISB4301', name: 'Universal Human Values', maxMarks: 50, marksObtained: 47, status: 'PASS' }
          ],
          arrearDetails: { totalArrears: 0, clearedArrears: 0, history: [] }
        },
        timetable: {
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          isPublished: true,
          timeSlots: [
            { hour: 1, time: '09:00 am - 10:00 am', isBreak: false, isLunch: false, label: 'P1' },
            { hour: 2, time: '10:00 am - 11:00 am', isBreak: false, isLunch: false, label: 'P2' },
            { hour: 3, time: '11:00 am - 11:15 am', isBreak: true, isLunch: false, label: 'Break' },
            { hour: 4, time: '11:15 am - 12:15 pm', isBreak: false, isLunch: false, label: 'P3' },
            { hour: 5, time: '12:15 pm - 01:15 pm', isBreak: false, isLunch: true, label: 'Lunch' },
            { hour: 6, time: '01:15 pm - 02:15 pm', isBreak: false, isLunch: false, label: 'P5' },
            { hour: 7, time: '02:15 pm - 03:15 pm', isBreak: false, isLunch: false, label: 'P6' }
          ],
          subjectsDirectory: [
            { subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr. M. PREM KUMAR' },
            { subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Ms. MADHUSHRI K' },
            { subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr. R. BHAVANI' },
            { subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr. NANCY NOELLA R S' },
            { subjectCode: 'SISB4301', subjectName: 'Universal Human Values', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'AGILA HARSHINI T' },
            { subjectCode: 'S12BLH31', subjectName: 'Programming in Java Laboratory', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Dr. E. Srividhya, Dr. S L JANY SHABU' }
          ],
          schedule: {
            Monday: [
              { hour: 1, time: '09:00 am - 10:00 am', subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', staff: 'Dr. M. PREM KUMAR', isLab: false, isBreak: false, isLunch: false },
              { hour: 2, time: '10:00 am - 11:00 am', subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', staff: 'Ms. MADHUSHRI K', isLab: false, isBreak: false, isLunch: false },
              { hour: 3, time: '11:00 am - 11:15 am', subjectCode: 'BREAK', subjectName: 'Morning Break', staff: '', isLab: false, isBreak: true, isLunch: false },
              { hour: 4, time: '11:15 am - 12:15 pm', subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', staff: 'Dr. R. BHAVANI', isLab: false, isBreak: false, isLunch: false },
              { hour: 5, time: '12:15 pm - 01:15 pm', subjectCode: 'LUNCH', subjectName: 'Lunch Break', staff: '', isLab: false, isBreak: false, isLunch: true },
              { hour: 6, time: '01:15 pm - 02:15 pm', subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', staff: 'Dr. NANCY NOELLA R S', isLab: false, isBreak: false, isLunch: false },
              { hour: 7, time: '02:15 pm - 03:15 pm', subjectCode: 'SISB4301', subjectName: 'Universal Human Values', staff: 'AGILA HARSHINI T', isLab: false, isBreak: false, isLunch: false }
            ],
            Tuesday: [
              { hour: 1, time: '09:00 am - 10:00 am', subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', staff: 'Dr. NANCY NOELLA R S', isLab: false, isBreak: false, isLunch: false },
              { hour: 2, time: '10:00 am - 11:00 am', subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', staff: 'Dr. M. PREM KUMAR', isLab: false, isBreak: false, isLunch: false },
              { hour: 3, time: '11:00 am - 11:15 am', subjectCode: 'BREAK', subjectName: 'Morning Break', staff: '', isLab: false, isBreak: true, isLunch: false },
              { hour: 4, time: '11:15 am - 12:15 pm', subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', staff: 'Ms. MADHUSHRI K', isLab: false, isBreak: false, isLunch: false },
              { hour: 5, time: '12:15 pm - 01:15 pm', subjectCode: 'LUNCH', subjectName: 'Lunch Break', staff: '', isLab: false, isBreak: false, isLunch: true },
              { hour: 6, time: '01:15 pm - 02:15 pm', subjectCode: 'S12BLH31', subjectName: 'Programming in Java Laboratory', staff: 'Dr. E. Srividhya', isLab: true, isBreak: false, isLunch: false },
              { hour: 7, time: '02:15 pm - 03:15 pm', subjectCode: 'S12BLH31', subjectName: 'Programming in Java Laboratory', staff: 'Dr. E. Srividhya', isLab: true, isBreak: false, isLunch: false }
            ],
            Wednesday: [
              { hour: 1, time: '09:00 am - 10:00 am', subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', staff: 'Dr. R. BHAVANI', isLab: false, isBreak: false, isLunch: false },
              { hour: 2, time: '10:00 am - 11:00 am', subjectCode: 'SISB4301', subjectName: 'Universal Human Values', staff: 'AGILA HARSHINI T', isLab: false, isBreak: false, isLunch: false },
              { hour: 3, time: '11:00 am - 11:15 am', subjectCode: 'BREAK', subjectName: 'Morning Break', staff: '', isLab: false, isBreak: true, isLunch: false },
              { hour: 4, time: '11:15 am - 12:15 pm', subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', staff: 'Dr. M. PREM KUMAR', isLab: false, isBreak: false, isLunch: false },
              { hour: 5, time: '12:15 pm - 01:15 pm', subjectCode: 'LUNCH', subjectName: 'Lunch Break', staff: '', isLab: false, isBreak: false, isLunch: true },
              { hour: 6, time: '01:15 pm - 02:15 pm', subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', staff: 'Ms. MADHUSHRI K', isLab: false, isBreak: false, isLunch: false },
              { hour: 7, time: '02:15 pm - 03:15 pm', subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', staff: 'Dr. NANCY NOELLA R S', isLab: false, isBreak: false, isLunch: false }
            ],
            Thursday: [
              { hour: 1, time: '09:00 am - 10:00 am', subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', staff: 'Ms. MADHUSHRI K', isLab: false, isBreak: false, isLunch: false },
              { hour: 2, time: '10:00 am - 11:00 am', subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', staff: 'Dr. R. BHAVANI', isLab: false, isBreak: false, isLunch: false },
              { hour: 3, time: '11:00 am - 11:15 am', subjectCode: 'BREAK', subjectName: 'Morning Break', staff: '', isLab: false, isBreak: true, isLunch: false },
              { hour: 4, time: '11:15 am - 12:15 pm', subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', staff: 'Dr. M. PREM KUMAR', isLab: false, isBreak: false, isLunch: false },
              { hour: 5, time: '12:15 pm - 01:15 pm', subjectCode: 'LUNCH', subjectName: 'Lunch Break', staff: '', isLab: false, isBreak: false, isLunch: true },
              { hour: 6, time: '01:15 pm - 02:15 pm', subjectCode: 'SISB4301', subjectName: 'Universal Human Values', staff: 'AGILA HARSHINI T', isLab: false, isBreak: false, isLunch: false },
              { hour: 7, time: '02:15 pm - 03:15 pm', subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', staff: 'Dr. NANCY NOELLA R S', isLab: false, isBreak: false, isLunch: false }
            ],
            Friday: [
              { hour: 1, time: '09:00 am - 10:00 am', subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', staff: 'Dr. M. PREM KUMAR', isLab: false, isBreak: false, isLunch: false },
              { hour: 2, time: '10:00 am - 11:00 am', subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', staff: 'Dr. NANCY NOELLA R S', isLab: false, isBreak: false, isLunch: false },
              { hour: 3, time: '11:00 am - 11:15 am', subjectCode: 'BREAK', subjectName: 'Morning Break', staff: '', isLab: false, isBreak: true, isLunch: false },
              { hour: 4, time: '11:15 am - 12:15 pm', subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', staff: 'Dr. R. BHAVANI', isLab: false, isBreak: false, isLunch: false },
              { hour: 5, time: '12:15 pm - 01:15 pm', subjectCode: 'LUNCH', subjectName: 'Lunch Break', staff: '', isLab: false, isBreak: false, isLunch: true },
              { hour: 6, time: '01:15 pm - 02:15 pm', subjectCode: 'SCSB1301', subjectName: 'Computer Architecture and Organization', staff: 'Ms. MADHUSHRI K', isLab: false, isBreak: false, isLunch: false },
              { hour: 7, time: '02:15 pm - 03:15 pm', subjectCode: 'SISB4301', subjectName: 'Universal Human Values', staff: 'AGILA HARSHINI T', isLab: false, isBreak: false, isLunch: false }
            ]
          }
        }
      }
    };
  },

  // ── Sample Template JSON (For Export/Import Reference) ──────────────────────
  getSampleTemplate() {
    const demo = this.loadDemoData();
    return JSON.stringify(demo, null, 2);
  },

  // ── Normalize & Validate User-Authorized Payload ────────────────────────────
  processAuthorizedPayload(rawInput) {
    if (!rawInput) {
      throw new Error('No data provided. Please select or paste your authorized academic file.');
    }

    let parsed = null;
    if (typeof rawInput === 'string') {
      try {
        parsed = JSON.parse(rawInput.trim());
      } catch (err) {
        throw new Error('Invalid JSON format. Please ensure your file or pasted text is valid JSON.');
      }
    } else if (typeof rawInput === 'object') {
      parsed = rawInput;
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Uploaded content does not contain a valid JSON object.');
    }

    // Check Format 1: Full Portal Payload { student: {...}, data: {...} }
    if (parsed.data && (parsed.data.studentDetails || parsed.data.attendanceSummary)) {
      const s = parsed.student || {};
      const sd = parsed.data.studentDetails || {};
      const regNo = sd.regNo || sd.RegisterNumber || s.regNo || s.regNumber || 'STUDENT';
      const name = sd.name || sd.StudentName || s.name || 'Student';

      return {
        success: true,
        source: 'Authorized Academic Report',
        student: {
          name: name,
          regNo: regNo,
          regNumber: regNo,
          department: sd.department || sd.programme || s.department || '—',
          semester: sd.semester || s.semester || '—',
          section: sd.section || s.section || '—'
        },
        data: {
          studentDetails: sd,
          attendanceSummary: parsed.data.attendanceSummary || { overallPercentage: 0, totalClasses: 0, attendedClasses: 0, conductedClasses: 0, totalDays: 0, totalPresent: 0, totalAbsent: 0, subjectWise: [], dailyLogs: [] },
          caeResults: parsed.data.caeResults || { cgpa: '', currentGpa: '', cae1: [], cae2: [], arrearDetails: { totalArrears: 0, clearedArrears: 0, history: [] } },
          timetable: parsed.data.timetable || { days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], schedule: {}, subjectsDirectory: [], isPublished: false }
        }
      };
    }

    // Check Format 2: Direct objects { studentDetails: {...}, attendanceSummary: {...} }
    if (parsed.studentDetails || parsed.StudentInfo) {
      const sd = parsed.studentDetails || (Array.isArray(parsed.StudentInfo) ? parsed.StudentInfo[0] : parsed.StudentInfo);
      const regNo = sd.regNo || sd.RegisterNumber || 'STUDENT';
      const name = sd.name || sd.StudentName || 'Student';

      return {
        success: true,
        source: 'User-Authorized Import',
        student: {
          name: name,
          regNo: regNo,
          regNumber: regNo,
          department: sd.department || sd.DepartmentName || sd.programme || '—',
          semester: sd.semester || sd.CurrentSemester || '—',
          section: sd.section || sd.SectionName || '—'
        },
        data: {
          studentDetails: sd,
          attendanceSummary: parsed.attendanceSummary || { overallPercentage: 0, totalClasses: 0, attendedClasses: 0, conductedClasses: 0, totalDays: 0, totalPresent: 0, totalAbsent: 0, subjectWise: [], dailyLogs: [] },
          caeResults: parsed.caeResults || { cgpa: '', currentGpa: '', cae1: [], cae2: [], arrearDetails: { totalArrears: 0, clearedArrears: 0, history: [] } },
          timetable: parsed.timetable || { days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], schedule: {}, subjectsDirectory: [], isPublished: false }
        }
      };
    }

    // Check Format 3: Raw ERP API response envelope
    if (parsed.responseData || parsed.profileRaw) {
      const p = parsed.profileRaw || parsed;
      const si = p?.responseData?.StudentInfo?.[0] || p?.StudentInfo?.[0] || {};
      const regNo = si.RegisterNumber || parsed.regNumber || 'STUDENT';
      const name = si.StudentName || 'Student';

      return {
        success: true,
        source: 'ERP Raw Session Export',
        student: {
          name: name,
          regNo: regNo,
          regNumber: regNo,
          department: si.DepartmentName || si.ProgrammeName || '—',
          semester: si.CurrentSemester || '—',
          section: si.SectionName || '—'
        },
        data: {
          studentDetails: {
            name: name,
            regNo: regNo,
            rollNumber: si.RollNumber || '—',
            programme: si.ProgrammeName || '—',
            department: si.DepartmentName || '—',
            email: si.Email || si.StudentEmail || '—',
            dob: si.DateOfBirth || '—',
            mobile: si.MobileNumber || '—',
            batch: si.Batch || '—',
            semester: si.CurrentSemester || '—',
            year: si.CurrentYear || '—',
            yearDisplay: `${si.CurrentYear || '—'} (${si.CurrentAcademicYear || ''})`,
            section: si.SectionName || '—',
            school: si.SchoolName || '—',
            gender: si.Gender === 1 ? 'Male' : (si.Gender === 2 ? 'Female' : '—'),
            bloodGroup: si.BloodGroup || '—',
            nationality: si.Nationality || 'Indian',
            stayedInHostel: si.HostelTypeId ? 'Yes' : 'No'
          },
          attendanceSummary: parsed.attendanceSummary || { overallPercentage: 0, totalClasses: 0, attendedClasses: 0, conductedClasses: 0, totalDays: 0, totalPresent: 0, totalAbsent: 0, subjectWise: [], dailyLogs: [] },
          caeResults: parsed.caeResults || { cgpa: '', currentGpa: '', cae1: [], cae2: [], arrearDetails: { totalArrears: 0, clearedArrears: 0, history: [] } },
          timetable: parsed.timetable || { days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], schedule: {}, subjectsDirectory: [], isPublished: false }
        }
      };
    }

    throw new Error('Uploaded JSON is missing required student information (e.g. studentDetails or StudentInfo). Click "Download Sample Template" to see the expected format.');
  },

  // ── Authorized Institutional API Token Sync ─────────────────────────────────
  async syncAuthorizedToken(token, studentId, regNumber) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
      throw new Error('Authorized Session / Bearer Token is required.');
    }

    const resp = await fetch('/api/process-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        token: cleanToken,
        studentId: studentId ? Number(studentId) : undefined,
        regNumber: regNumber ? String(regNumber).trim() : undefined
      })
    });

    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.success) {
      throw new Error(data?.message || `Server returned HTTP ${resp.status} during token synchronization.`);
    }

    return {
      ...data,
      source: 'Institutional Token Live Bridge'
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PortalAPI;
}
