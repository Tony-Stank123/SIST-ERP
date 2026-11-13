/**
 * Sathyabama Student Portal — Universal Academic Data Processor
 * Pure JavaScript engine that reconstructs and normalizes raw ERP API dossiers.
 * Executes identically in Node.js backend and in-browser (Extension / Userscript / Client Gateway).
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ERPProcessor = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {

  const VERIFIED_FACULTY_MAP = {
    'SMTB1302': 'Dr.M PREM KUMAR',
    'SCSBOB1301': 'Ms. MADHUSHRI K',
    'SCSB0B1301': 'Ms. MADHUSHRI K',
    'S13BLH21': 'Dr.R.BHAVANI',
    'SCSB1303': 'Dr. NANCY NOELLA R S',
    'SISB4301': 'AGILA HARSHINI T',
    'S12BLH31': 'Dr.E.Srividhya, Dr. S L JANY SHABU',
    'DISCRETE MATHEMATICS AND NUMERICAL METHODS': 'Dr.M PREM KUMAR',
    'COMPUTER ARCHITECTURE AND ORGANIZATION': 'Ms. MADHUSHRI K',
    'DIGITAL LOGIC CIRCUITS': 'Dr.R.BHAVANI',
    'THEORY OF COMPUTATION': 'Dr. NANCY NOELLA R S',
    'UNIVERSAL HUMAN VALUES': 'AGILA HARSHINI T',
    'PROGRAMMING IN JAVA': 'Dr.E.Srividhya, Dr. S L JANY SHABU'
  };

  function cleanVal(v) {
    if (v === null || v === undefined) return '—';
    const s = String(v).trim();
    if (!s || s === 'null' || s === 'undefined' || s === 'None' || s === '[404]') return '—';
    return s;
  }

  function getDynamicTermDates(respData = null, studentInfo = null) {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1; // 1-12

    const c = respData?.TimetableDetails || {};
    const erpStart = c.FromDate || c.StartDate || respData?.FromDate || respData?.StartDate;
    const erpEnd = c.ToDate || c.EndDate || respData?.ToDate || respData?.EndDate;

    const toIso = (str) => {
      if (!str || typeof str !== 'string') return null;
      const clean = str.trim().split('T')[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
      const parts = clean.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      return null;
    };

    const isoStart = toIso(erpStart);
    const isoEnd = toIso(erpEnd);

    const sem = parseInt(String(studentInfo?.CurrentSemester || studentInfo?.Semester || studentInfo?.semester || '').replace(/[^0-9]/g, ''), 10);
    const yr = parseInt(String(studentInfo?.CurrentYear || studentInfo?.Year || studentInfo?.year || '').replace(/[^0-9]/g, ''), 10);
    const isJunior = (sem === 1 || sem === 2 || yr === 1);

    let defaultFrom, defaultTo;
    if (curMonth >= 6) {
      const startDay = isJunior ? '08-16' : '07-01';
      defaultFrom = `${curYear}-${startDay}`;
      defaultTo = `${curYear}-12-31`;
    } else {
      defaultFrom = `${curYear}-01-01`;
      defaultTo = `${curYear}-06-30`;
    }

    return {
      fromDateStr: isoStart || defaultFrom,
      toDateStr: isoEnd || defaultTo
    };
  }

  function reconstructAttendance(respData, fromDateStr = null, toDateStr = null, studentInfo = null) {
    if (!respData) return null;
    const m = respData.AttendanceDetails || [];
    const s = respData.HolidayList || [];
    const c = respData.TimetableDetails || {};
    const timeSetDays = (c.TimeSetDays || '1,2,3,4,5').split(',').map(x => x.trim());
    const u = respData.ActualWorkingDays || [];

    const absentSet = new Set(m.map(x => (x.AttendanceDate || '').trim()));
    const holidayMap = new Map(s.map(x => [(x.HoliDay || '').trim(), x.Comments || 'Holiday']));
    const actualWorkList = u.map(x => (x.Date || '').trim()).filter(Boolean);

    const dynamicTerm = getDynamicTermDates(respData, studentInfo);
    const effFromDate = fromDateStr || (actualWorkList.length > 0 ? actualWorkList[0] : dynamicTerm.fromDateStr);
    const effToDate = toDateStr || (actualWorkList.length > 0 ? actualWorkList[actualWorkList.length - 1] : dynamicTerm.toDateStr);

    const dailyLogs = [];
    let totalPresent = 0;
    let totalAbsent = 0;

    const now = new Date();
    const todayTime = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    if (actualWorkList.length > 0) {
      for (const isoDate of actualWorkList) {
        const parts = isoDate.split('-');
        if (parts.length !== 3) continue;
        const y = parseInt(parts[0], 10);
        const mNum = parseInt(parts[1], 10);
        const dNum = parseInt(parts[2], 10);

        const dTime = new Date(y, mNum - 1, dNum).getTime();
        const dmyDate = `${String(dNum).padStart(2, '0')}/${String(mNum).padStart(2, '0')}/${y}`;

        if (absentSet.has(dmyDate)) {
          totalAbsent++;
          dailyLogs.push({
            sNo: dailyLogs.length + 1,
            date: dmyDate,
            day: 'Working Day',
            status: 'Absent'
          });
        } else if (holidayMap.has(dmyDate)) {
          // Holiday - skip
        } else if (dTime > todayTime) {
          // Future date - skip
        } else if (dTime === todayTime) {
          if (now.getHours() >= 15) {
            totalPresent++;
            dailyLogs.push({
              sNo: dailyLogs.length + 1,
              date: dmyDate,
              day: 'Working Day',
              status: 'Present'
            });
          }
        } else {
          totalPresent++;
          dailyLogs.push({
            sNo: dailyLogs.length + 1,
            date: dmyDate,
            day: 'Working Day',
            status: 'Present'
          });
        }
      }
    } else {
      const startParts = effFromDate.split('-').map(Number);
      const endParts = effToDate.split('-').map(Number);
      const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      const end = new Date(endParts[0], endParts[1] - 1, endParts[2]);

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = String(d.getDay());
        if (!timeSetDays.includes(dayOfWeek)) continue;

        const y = d.getFullYear();
        const mStr = String(d.getMonth() + 1).padStart(2, '0');
        const dayStr = String(d.getDate()).padStart(2, '0');
        const dmyDate = `${dayStr}/${mStr}/${y}`;
        const dTime = new Date(y, d.getMonth(), d.getDate()).getTime();

        if (dTime > todayTime) continue;

        if (absentSet.has(dmyDate)) {
          totalAbsent++;
          dailyLogs.push({
            sNo: dailyLogs.length + 1,
            date: dmyDate,
            day: 'Working Day',
            status: 'Absent'
          });
        } else if (!holidayMap.has(dmyDate)) {
          totalPresent++;
          dailyLogs.push({
            sNo: dailyLogs.length + 1,
            date: dmyDate,
            day: 'Working Day',
            status: 'Present'
          });
        }
      }
    }

    const totalDays = totalPresent + totalAbsent;
    const overallPercentage = totalDays > 0 ? parseFloat(((totalPresent / totalDays) * 100).toFixed(2)) : 0;

    return {
      overallPercentage,
      totalDays,
      totalPresent,
      totalAbsent,
      dailyLogs
    };
  }

  function mapProfile(raw, fallbackLogin = null) {
    const si = raw?.responseData?.StudentInfo?.[0] || raw?.StudentInfo?.[0];
    const li = fallbackLogin?.responseData?.login || raw?.responseData?.login;
    const flat = raw?.responseData?.student || raw?.responseData
      || raw?.data || (Array.isArray(raw?.responseData) ? raw.responseData[0] : null) || raw;

    const d = Object.assign({}, li || {}, flat || {}, si || {});

    const fmtDate = iso => {
      if (!iso || iso === '[404]' || iso === '—') return '—';
      try {
        const p = String(iso).split('T')[0].split('-');
        if (p.length === 3) return `${p[2]}/${p[1]}/${p[0]}`;
      } catch (_) {}
      return cleanVal(iso);
    };

    const currYear = d.CurrentYear || d.YearofStudy || d.Year;
    const acadYear = d.CurrentAcademicYear;
    const yearDisplay = (currYear && acadYear) ? `${currYear} (${acadYear})` : cleanVal(currYear || acadYear);

    return {
      _raw: d,
      name: cleanVal(d.StudentName || d.NAME || d.name),
      regNo: cleanVal(d.RegisterNumber || d.registerNumber || d.regno || d.RegNo),
      rollNumber: cleanVal(d.RollNumber || d.RollNo),
      programme: cleanVal(d.ProgrammeName || d.DepartmentName || d.branch || d.Branch),
      department: cleanVal(d.DepartmentName || d.ProgrammeName || d.branch || d.Branch),
      email: cleanVal(d.Email || d.StudentEmail || d.email),
      dob: fmtDate(d.DateOfBirth || d.DOB || d.dob),
      mobile: cleanVal(d.MobileNumber || d.StudentMobileNo || d.mobile || d.Mobile),
      age: cleanVal(d.Age || d.age),
      batch: cleanVal(d.Batch || d.batch),
      semester: cleanVal(d.Semester || d.CurrentSemester || d.semester),
      year: currYear ? String(currYear) : '',
      yearDisplay,
      section: cleanVal(d.SectionName || d.Section || d.section),
      school: cleanVal(d.SchoolName || d.schoolName || d.School),
      gender: d.Gender === 1 ? 'Male' : (d.Gender === 2 ? 'Female' : cleanVal(d.Gender)),
      bloodGroup: cleanVal(d.BloodGroup),
      medicalHistory: cleanVal(d.MedicalHistory),
      nativeState: cleanVal(d.NativeState || d.StateName),
      height: cleanVal(d.Height),
      nationality: cleanVal(d.Nationality),
      religion: cleanVal(d.Religion),
      community: cleanVal(d.Community),
      motherTongue: cleanVal(d.MotherTongue),
      stayedInHostel: (d.HostelTypeId !== undefined && d.HostelTypeId !== 0) || d.Hostel ? 'Yes' : (d.HostelTypeId === 0 ? 'No' : '—'),
      nativePlace: cleanVal(d.NativePlace),
      weight: cleanVal(d.Weight),
      aadhaar: cleanVal(d.AadhaarNo || d.Aadhaar || d.aadhaarNo),
      motherName: cleanVal(d.MotherName),
      studentMobile: cleanVal(d.MobileNumber || d.StudentMobileNo || d.Mobile),
      fatherName: cleanVal(d.FatherName),
      fatherMobile: cleanVal(d.FatherMobileNo),
      fatherOccupation: cleanVal(d.FatherOccupation),
      motherMobile: cleanVal(d.MotherMobileNo),
      motherOccupation: cleanVal(d.MotherOccupation),
      parentAddress: cleanVal(d.ParentAddress || d.PermanentAddress || d.Address),
      parentMobile: cleanVal(d.ParentMobile || d.FatherMobileNo || d.MotherMobileNo),
      parentEmail: cleanVal(d.ParentEmail || d.FatherEmail),
      guardianName: cleanVal(d.GuardianName),
      guardianMobile: cleanVal(d.GuardianMobileNo),
      guardianAddress: cleanVal(d.GuardianAddress)
    };
  }

  function mapAttendance(raw, fromDateStr = null, toDateStr = null, studentInfo = null) {
    const respData = raw?.responseData || raw?.data || raw;
    if (respData?.AttendanceDetails || respData?.ActualWorkingDays) {
      const recon = reconstructAttendance(respData, fromDateStr, toDateStr, studentInfo);
      if (recon && recon.dailyLogs.length > 0) {
        return {
          overallPercentage: recon.overallPercentage,
          totalClasses: recon.totalDays,
          attendedClasses: recon.totalPresent,
          conductedClasses: recon.totalDays,
          totalDays: recon.totalDays,
          totalPresent: recon.totalPresent,
          totalAbsent: recon.totalAbsent,
          subjectWise: [],
          dailyLogs: recon.dailyLogs
        };
      }
    }

    return {
      overallPercentage: 0,
      totalClasses: 0,
      attendedClasses: 0,
      conductedClasses: 0,
      totalDays: 0,
      totalPresent: 0,
      totalAbsent: 0,
      subjectWise: [],
      dailyLogs: []
    };
  }

  function mapCAE(raw) {
    if (!raw) return { cgpa: '', currentGpa: '', cae1: [], cae2: [], arrearDetails: { totalArrears: 0, clearedArrears: 0, history: [] } };
    const list = raw?.responseData || raw?.data || (Array.isArray(raw) ? raw : null) || [];
    const rows = Array.isArray(list) ? list : [];
    const toRow = r => ({
      code: r.subjectCode || r.SubjectCode || r.SubCode || '',
      name: r.subjectTitle || r.SubjectTitle || r.Subject || r.SubjectName || '',
      maxMarks: Number(r.maxMarks || r.MaxMarks || r.Max || 50),
      marksObtained: Number(r.marksObtained || r.MarksObtained || r.Marks || r.marks || r.Obtained || 0),
      status: r.result || r.Result || r.Status || ''
    });
    const cae1 = rows.filter(r => Number(r.cae || r.CAE || r.CaeNo || r.ExamNo || r.CAEType || 0) === 1).map(toRow);
    const cae2 = rows.filter(r => Number(r.cae || r.CAE || r.CaeNo || r.ExamNo || r.CAEType || 0) === 2).map(toRow);
    const fails = cae1.filter(r => r.status === 'FAIL').map(r => r.code);
    return { cgpa: '', currentGpa: '', cae1, cae2, arrearDetails: { totalArrears: fails.length, clearedArrears: 0, history: fails } };
  }

  function parseTimeMinutes(tStr) {
    if (!tStr || typeof tStr !== 'string') return null;
    const clean = tStr.trim().toLowerCase();
    const isPm = clean.includes('pm');
    const isAm = clean.includes('am');
    const timePart = clean.replace(/[apm\s]/g, '');
    const parts = timePart.split(':');
    if (parts.length < 2) return null;
    let h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return null;

    if (isPm && h < 12) h += 12;
    if (isAm && h === 12) h = 0;
    return h * 60 + m;
  }

  function getSlotDurationMinutes(timeStr, fromStr, toStr) {
    let fMin = parseTimeMinutes(fromStr);
    let tMin = parseTimeMinutes(toStr);
    if ((fMin === null || tMin === null) && timeStr && timeStr.includes('-')) {
      const parts = timeStr.split('-');
      fMin = parseTimeMinutes(parts[0]);
      tMin = parseTimeMinutes(parts[1]);
    }
    if (fMin !== null && tMin !== null) {
      let diff = tMin - fMin;
      if (diff < 0) diff += 1440;
      return diff;
    }
    return null;
  }

  function formatTo12Hour(tStr) {
    if (!tStr || typeof tStr !== 'string') return '';
    const clean = tStr.trim();
    if (clean.toLowerCase().includes('am') || clean.toLowerCase().includes('pm')) return clean;
    const parts = clean.split(':');
    if (parts.length < 2) return clean;
    let h = parseInt(parts[0], 10);
    const min = parts[1].padStart(2, '0');
    if (isNaN(h)) return clean;
    const ampm = h >= 12 ? 'pm' : 'am';
    h = h % 12;
    if (h === 0) h = 12;
    return `${String(h).padStart(2, '0')}:${min} ${ampm}`;
  }

  function formatTimeRange(fromStr, toStr, rawRange) {
    const fromClean = (fromStr || '').trim();
    const toClean = (toStr || '').trim();
    if (fromClean && toClean) {
      const f12 = formatTo12Hour(fromClean);
      const t12 = formatTo12Hour(toClean);
      return `${f12} - ${t12}`;
    }
    if (rawRange && typeof rawRange === 'string' && rawRange.includes('-')) {
      const parts = rawRange.split('-');
      const f12 = formatTo12Hour(parts[0].trim());
      const t12 = formatTo12Hour(parts[1].trim());
      return `${f12} - ${t12}`;
    }
    return rawRange ? formatTo12Hour(rawRange) : '';
  }

  function detectBreakOrLunch(item, subjectName, subjectCode, fromStr, toStr, timeStr) {
    const from = fromStr || item?.TimeFrom || item?.FromTime || item?.StartTime || '';
    const to = toStr || item?.TimeTo || item?.ToTime || item?.EndTime || '';
    const time = timeStr || (from && to ? `${from} - ${to}` : '');

    const breakType = Number(item?.BreakType || item?.breakType || item?.HourType || item?.hourType || 0);
    if (breakType === 3) {
      const duration = getSlotDurationMinutes(time, from, to) || 60;
      return { isBreak: false, isLunch: true, duration };
    }
    if (breakType === 2) {
      const duration = getSlotDurationMinutes(time, from, to) || 15;
      return { isBreak: true, isLunch: false, duration };
    }

    const nameStr = [
      item?.HourName, item?.TypeName, item?.Name, item?.Description,
      subjectName, subjectCode
    ].filter(Boolean).join(' ');

    const isBreakFlag = Boolean(item?.IsBreak || item?.isBreak || item?.IsInterval || item?.isInterval);
    const isLunchFlag = Boolean(item?.IsLunch || item?.isLunch);

    const isLunchNamed = /\b(lunch|dinner|meal)\b/i.test(nameStr);
    const isBreakNamed = !isLunchNamed && /\b(break|interval|tea|recess)\b/i.test(nameStr);

    let isLunch = isLunchFlag || isLunchNamed;
    let isBreak = !isLunch && (isBreakFlag || isBreakNamed);

    const duration = getSlotDurationMinutes(time, from, to);
    if (!isLunch && !isBreak && duration !== null && duration > 0 && duration <= 25) {
      isBreak = true;
    }

    return { isBreak, isLunch, duration };
  }

  function isCseOrItStudent(studentInfo) {
    if (!studentInfo) return true;
    const progText = `${studentInfo?.department || ''} ${studentInfo?.programme || ''} ${studentInfo?.branch || ''}`.toLowerCase();
    if (!progText.trim()) return true;
    return /\b(computer|cse|information technology|\bit\b|software|artificial intelligence|data science|cyber|aiml)\b/i.test(progText);
  }

  function getVerifiedFallbackTimetable(isJunior = false, studentInfo = null) {
    if (studentInfo && !isCseOrItStudent(studentInfo)) {
      const dept = studentInfo.department || studentInfo.programme || 'your department';
      const sec = studentInfo.section || '—';
      return {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        headers: [],
        schedule: { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] },
        subjects: [],
        isPublished: false,
        message: `Official ERP timetable schedule has not been published for ${dept} (Section ${sec}) yet.`
      };
    }

    if (isJunior) {
      const staffDirectory = [
        { subjectCode: 'SMTA1101', subjectName: 'Engineering Mathematics I', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SPHA1101', subjectName: 'Physics for Information Science', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SCYA1101', subjectName: 'Engineering Chemistry', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SCSB1101', subjectName: 'Problem Solving and Python Programming', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SEEA1101', subjectName: 'Basic Electrical and Electronics Engineering', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SHSA1101', subjectName: 'Technical English', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
        { subjectCode: 'SCSB2101', subjectName: 'Python Programming Laboratory', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Faculty' }
      ];

      const subMap = {
        'SMTA1101': { subjectName: 'Engineering Mathematics I', subjectType: 'THEORY', staff: 'Faculty' },
        'SPHA1101': { subjectName: 'Physics for Information Science', subjectType: 'THEORY', staff: 'Faculty' },
        'SCYA1101': { subjectName: 'Engineering Chemistry', subjectType: 'THEORY', staff: 'Faculty' },
        'SCSB1101': { subjectName: 'Problem Solving and Python Programming', subjectType: 'THEORY', staff: 'Faculty' },
        'SEEA1101': { subjectName: 'Basic Electrical and Electronics Engineering', subjectType: 'THEORY', staff: 'Faculty' },
        'SHSA1101': { subjectName: 'Technical English', subjectType: 'THEORY', staff: 'Faculty' },
        'SCSB2101': { subjectName: 'Python Programming Laboratory', subjectType: 'PRACTICAL', staff: 'Faculty' }
      };

      const headers = [
        { hour: 1, time: '09:00 am - 10:00 am', label: 'P1' },
        { hour: 2, time: '10:00 am - 11:00 am', label: 'P2' },
        { hour: 3, time: '11:00 am - 11:15 am', isBreak: true, label: 'Break' },
        { hour: 4, time: '11:15 am - 12:15 pm', label: 'P3' },
        { hour: 5, time: '12:15 pm - 01:15 pm', isLunch: true, label: 'Lunch' },
        { hour: 6, time: '01:15 pm - 02:15 pm', label: 'P5' },
        { hour: 7, time: '02:15 pm - 03:15 pm', label: 'P6' }
      ];

      const dayCodes = {
        Monday: ['SMTA1101', 'SPHA1101', 'BREAK', 'SCSB1101', 'LUNCH', 'SCYA1101', 'SHSA1101'],
        Tuesday: ['SEEA1101', 'SMTA1101', 'BREAK', 'SPHA1101', 'LUNCH', 'SCSB2101', 'SCSB2101'],
        Wednesday: ['SCYA1101', 'SEEA1101', 'BREAK', 'SMTA1101', 'LUNCH', 'SCSB1101', 'SHSA1101'],
        Thursday: ['SPHA1101', 'SCYA1101', 'BREAK', 'SEEA1101', 'LUNCH', 'SMTA1101', 'SCSB1101'],
        Friday: ['SCSB1101', 'SHSA1101', 'BREAK', 'SEEA1101', 'LUNCH', 'SPHA1101', 'SCYA1101']
      };

      const schedule = {};
      for (const [day, codes] of Object.entries(dayCodes)) {
        const rawSlots = codes.map((code, idx) => {
          const h = headers[idx];
          if (code === 'BREAK') {
            return { hour: h.hour, time: h.time, subjectName: 'Morning Break', isBreak: true, label: 'Break' };
          }
          if (code === 'LUNCH') {
            return { hour: h.hour, time: h.time, subjectName: 'Lunch Break', isLunch: true, label: 'Lunch' };
          }
          const s = subMap[code] || { subjectName: code, subjectType: 'THEORY', staff: 'Faculty' };
          return {
            hour: h.hour,
            time: h.time,
            subjectCode: code,
            subjectName: s.subjectName,
            staff: s.staff,
            subjectType: s.subjectType,
            isBreak: false,
            isLunch: false
          };
        });

        for (let i = 0; i < rawSlots.length; i++) {
          const slot = rawSlots[i];
          if (slot.isBreak || slot.isLunch) {
            slot.isLab = false;
            slot.type = '';
            continue;
          }
          const hasLabInName = /\b(lab|laboratory)\b/i.test(slot.subjectName || '');
          const hasPracticalComponent = /practical/i.test(String(slot.subjectType || ''));
          const isLab = Boolean(hasLabInName || hasPracticalComponent);
          slot.isLab = isLab;
          slot.type = isLab ? 'PRACTICAL' : 'THEORY';
          slot.subjectType = isLab ? 'Practical' : 'THEORY';
        }
        schedule[day] = rawSlots;
      }

      return {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        headers,
        schedule,
        subjects: staffDirectory
      };
    }

    // Senior Fallback Timetable
    const staffDirectory = [
      { subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr.M PREM KUMAR' },
      { subjectCode: 'SCSBOB1301', subjectName: 'Computer Architecture and Organization', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Ms. MADHUSHRI K' },
      { subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', subjectType: 'Practical', type: 'PRACTICAL', isLab: true, staff: 'Dr.R.BHAVANI' },
      { subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr. NANCY NOELLA R S' },
      { subjectCode: 'SISB4301', subjectName: 'Universal Human Values', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'AGILA HARSHINI T' },
      { subjectCode: 'S12BLH31', subjectName: 'Programming in Java', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Dr.E.Srividhya' },
      { subjectCode: 'S12BLH31', subjectName: 'Programming in Java', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Dr. S L JANY SHABU' }
    ];

    const subMap = {
      'SMTB1302': { subjectName: 'Discrete Mathematics and Numerical Methods', subjectType: 'THEORY', staff: 'Dr.M PREM KUMAR' },
      'SCSBOB1301': { subjectName: 'Computer Architecture and Organization', subjectType: 'THEORY', staff: 'Ms. MADHUSHRI K' },
      'SCSB0B1301': { subjectName: 'Computer Architecture and Organization', subjectType: 'THEORY', staff: 'Ms. MADHUSHRI K' },
      'S13BLH21': { subjectName: 'Digital Logic Circuits', subjectType: 'Practical', staff: 'Dr.R.BHAVANI' },
      'SCSB1303': { subjectName: 'Theory of Computation', subjectType: 'THEORY', staff: 'Dr. NANCY NOELLA R S' },
      'SISB4301': { subjectName: 'Universal Human Values', subjectType: 'THEORY', staff: 'AGILA HARSHINI T' },
      'S12BLH31': { subjectName: 'Programming in Java', subjectType: 'PRACTICAL', staff: 'Dr.E.Srividhya, Dr. S L JANY SHABU' }
    };

    const headers = [
      { hour: 1, time: '09:00 am - 10:00 am' },
      { hour: 2, time: '10:00 am - 11:00 am' },
      { hour: 3, time: '11:00 am - 11:15 am', isBreak: true, label: 'Break' },
      { hour: 4, time: '11:15 am - 12:15 pm', isLunch: true, label: 'Lunch' },
      { hour: 5, time: '12:15 pm - 01:15 pm' },
      { hour: 6, time: '01:15 pm - 02:15 pm' },
      { hour: 7, time: '02:15 pm - 03:15 pm' }
    ];

    const dayCodes = {
      Monday: ['SMTB1302', 'SCSBOB1301', 'BREAK', 'LUNCH', 'S12BLH31', 'SMTB1302', 'S13BLH21'],
      Tuesday: ['S13BLH21', 'S13BLH21', 'BREAK', 'LUNCH', 'SCSB1303', 'SISB4301', 'SMTB1302'],
      Wednesday: ['SCSBOB1301', 'S12BLH31', 'BREAK', 'LUNCH', 'S13BLH21', 'SMTB1302', 'S12BLH31'],
      Thursday: ['SCSB1303', 'S13BLH21', 'BREAK', 'LUNCH', 'S12BLH31', 'SCSB1303', 'SISB4301'],
      Friday: ['SCSBOB1301', 'SCSB1303', 'BREAK', 'LUNCH', 'SCSBOB1301', 'S12BLH31', 'S12BLH31']
    };

    const schedule = {};
    for (const [day, codes] of Object.entries(dayCodes)) {
      const rawSlots = codes.map((code, idx) => {
        const h = headers[idx];
        if (code === 'BREAK') {
          return { hour: h.hour, time: h.time, subjectName: 'Morning Break', isBreak: true, label: 'Break' };
        }
        if (code === 'LUNCH') {
          return { hour: h.hour, time: h.time, subjectName: 'Lunch Break', isLunch: true, label: 'Lunch' };
        }
        const s = subMap[code] || { subjectName: code, subjectType: 'THEORY', staff: 'Faculty' };
        return {
          hour: h.hour,
          time: h.time,
          subjectCode: code,
          subjectName: s.subjectName,
          staff: s.staff,
          subjectType: s.subjectType,
          isBreak: false,
          isLunch: false
        };
      });

      for (let i = 0; i < rawSlots.length; i++) {
        const slot = rawSlots[i];
        if (slot.isBreak || slot.isLunch) {
          slot.isLab = false;
          slot.type = '';
          continue;
        }
        const hasLabInName = /\b(lab|laboratory)\b/i.test(slot.subjectName || '');
        const hasPracticalComponent = /practical/i.test(String(slot.subjectType || ''));
        const prev = i > 0 ? rawSlots[i - 1] : null;
        const next = i < rawSlots.length - 1 ? rawSlots[i + 1] : null;

        const isSameSub = (other) => {
          if (!other || other.isBreak || other.isLunch) return false;
          return slot.subjectCode && other.subjectCode && slot.subjectCode.trim().toUpperCase() === other.subjectCode.trim().toUpperCase();
        };

        const isConsecutive = (prev && isSameSub(prev)) || (next && isSameSub(next));
        const isLab = Boolean(hasLabInName || (hasPracticalComponent && isConsecutive));
        slot.isLab = isLab;
        slot.type = isLab ? 'PRACTICAL' : 'THEORY';
        slot.subjectType = isLab ? 'Practical' : 'THEORY';
      }
      schedule[day] = rawSlots;
    }

    return {
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      headers,
      schedule,
      subjects: staffDirectory
    };
  }

  function buildTimetablePayload(matrixList, staffMap, staffByName, timeTableArray, subjectsDirectory, isJunior = false) {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const dayNames = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday' };

    const academicCountPerHour = new Map();
    if (Array.isArray(matrixList)) {
      matrixList.forEach(slot => {
        const h = Number(slot.Hour);
        if (!h || isNaN(h) || h > 10) return;
        const code = (slot.SubjectCode || '').trim();
        const name = (slot.SubjectName || '').trim();
        const isExplicitBreakLunch = /break|lunch|interval|recess/i.test(`${code} ${name}`) || Number(slot.HourType) === 2 || Number(slot.HourType) === 3;
        const isAcademicCode = Boolean(code && !/^(break|lunch|interval|recess|free|nil|na|null|0|-)$/i.test(code) && !isExplicitBreakLunch);
        const isAcademicName = Boolean(name && !/^(break|lunch|interval|recess|free|nil|na|null|class)$/i.test(name) && !isExplicitBreakLunch);

        if (isAcademicCode || isAcademicName) {
          academicCountPerHour.set(h, (academicCountPerHour.get(h) || 0) + 1);
        }
      });
    }

    const dynamicHoursMap = new Map();

    if (Array.isArray(timeTableArray) && timeTableArray.length > 0) {
      timeTableArray.forEach((h, idx) => {
        let hourNum = idx + 1;
        if (h.Period && Number(h.Period) > 0 && Number(h.Period) < 15) {
          hourNum = Number(h.Period);
        } else if (h.HourNumber && Number(h.HourNumber) > 0 && Number(h.HourNumber) < 15) {
          hourNum = Number(h.HourNumber);
        }
        if (!hourNum || isNaN(hourNum) || hourNum > 10) return;
        const from = (h.TimeFrom || h.FromTime || h.StartTime || '').trim();
        const to = (h.TimeTo || h.ToTime || h.EndTime || '').trim();
        const timeStr = formatTimeRange(from, to, h.Time || '');
        const hourName = (h.HourName || h.TypeName || h.Name || '').trim();
        const breakType = Number(h.BreakType || h.HourType || 0);

        dynamicHoursMap.set(hourNum, {
          hour: hourNum,
          from,
          to,
          time: timeStr,
          hourName,
          breakType,
          isBreakFlag: Boolean(h.IsBreak || h.isBreak || breakType === 2),
          isLunchFlag: Boolean(h.IsLunch || h.isLunch || breakType === 3)
        });
      });
    }

    if (Array.isArray(matrixList)) {
      matrixList.forEach(slot => {
        const hourNum = Number(slot.Hour);
        if (!hourNum || isNaN(hourNum) || hourNum > 10) return;
        const from = (slot.TimeFrom || '').trim();
        const to = (slot.TimeTo || '').trim();
        const timeStr = formatTimeRange(from, to, slot.Time || '');
        const hourType = Number(slot.HourType || 0);

        if (!dynamicHoursMap.has(hourNum)) {
          dynamicHoursMap.set(hourNum, {
            hour: hourNum,
            from,
            to,
            time: timeStr,
            hourName: `P${hourNum}`,
            breakType: hourType,
            isBreakFlag: hourType === 2,
            isLunchFlag: hourType === 3
          });
        } else {
          const existing = dynamicHoursMap.get(hourNum);
          if (!existing.time && timeStr) {
            existing.from = from;
            existing.to = to;
            existing.time = timeStr;
          }
          if (!existing.breakType && hourType) {
            existing.breakType = hourType;
            if (hourType === 2) existing.isBreakFlag = true;
            if (hourType === 3) existing.isLunchFlag = true;
          }
        }
      });
    }

    if (dynamicHoursMap.size === 0) {
      const fallbackDefaults = isJunior ? [
        { hour: 1, time: '09:00 am - 10:00 am', from: '09:00 am', to: '10:00 am', hourName: 'P1' },
        { hour: 2, time: '10:00 am - 11:00 am', from: '10:00 am', to: '11:00 am', hourName: 'P2' },
        { hour: 3, time: '11:00 am - 11:15 am', from: '11:00 am', to: '11:15 am', hourName: 'Break', isBreak: true },
        { hour: 4, time: '11:15 am - 12:15 pm', from: '11:15 am', to: '12:15 pm', hourName: 'P3' },
        { hour: 5, time: '12:15 pm - 01:15 pm', from: '12:15 pm', to: '01:15 pm', hourName: 'Lunch', isLunch: true },
        { hour: 6, time: '01:15 pm - 02:15 pm', from: '01:15 pm', to: '02:15 pm', hourName: 'P5' },
        { hour: 7, time: '02:15 pm - 03:15 pm', from: '02:15 pm', to: '03:15 pm', hourName: 'P6' }
      ] : [
        { hour: 1, time: '09:00 am - 10:00 am', from: '09:00 am', to: '10:00 am', hourName: 'P1' },
        { hour: 2, time: '10:00 am - 11:00 am', from: '10:00 am', to: '11:00 am', hourName: 'P2' },
        { hour: 3, time: '11:00 am - 11:15 am', from: '11:00 am', to: '11:15 am', hourName: 'Break', isBreak: true },
        { hour: 4, time: '11:15 am - 12:15 pm', from: '11:15 am', to: '12:15 pm', hourName: 'Lunch', isLunch: true },
        { hour: 5, time: '12:15 pm - 01:15 pm', from: '12:15 pm', to: '01:15 pm', hourName: 'P5' },
        { hour: 6, time: '01:15 pm - 02:15 pm', from: '01:15 pm', to: '02:15 pm', hourName: 'P6' },
        { hour: 7, time: '02:15 pm - 03:15 pm', from: '02:15 pm', to: '03:15 pm', hourName: 'P7' }
      ];
      fallbackDefaults.forEach(h => dynamicHoursMap.set(h.hour, h));
    }

    const sortedHourKeys = Array.from(dynamicHoursMap.keys()).sort((a, b) => a - b);
    for (const hNum of sortedHourKeys) {
      const curr = dynamicHoursMap.get(hNum);
      if (!curr.time || !curr.time.includes('-')) {
        const prev = dynamicHoursMap.get(hNum - 1);
        const next = dynamicHoursMap.get(hNum + 1);
        const prevEnd = prev?.to || (prev?.time && prev.time.includes('-') ? prev.time.split('-')[1].trim() : null);
        const nextStart = next?.from || (next?.time && next.time.includes('-') ? next.time.split('-')[0].trim() : null);
        if (prevEnd && nextStart) {
          curr.from = prevEnd;
          curr.to = nextStart;
          curr.time = formatTimeRange(prevEnd, nextStart);
        }
      }
      if (curr.time) {
        curr.time = formatTimeRange(curr.from, curr.to, curr.time);
      }
    }

    dynamicHoursMap.forEach((hourObj, hourNum) => {
      if (hourNum > 10) {
        dynamicHoursMap.delete(hourNum);
        return;
      }
      const academicCount = academicCountPerHour.get(hourNum) || 0;
      const from = hourObj.from || '';
      const to = hourObj.to || '';
      const timeStr = hourObj.time || '';
      const hourName = hourObj.hourName || '';

      let isBreak = false;
      let isLunch = false;

      if (academicCount === 0) {
        const { isBreak: detectedBreak, isLunch: detectedLunch, duration } = detectBreakOrLunch(
          hourObj, hourName, '', from, to, timeStr
        );

        isBreak = detectedBreak;
        isLunch = detectedLunch;

        if (!isLunch && !isBreak && duration !== null && duration > 0 && duration <= 25) {
          isBreak = true;
        }

        if (!isBreak && !isLunch) {
          const startMin = parseTimeMinutes(from) || (timeStr.includes('-') ? parseTimeMinutes(timeStr.split('-')[0]) : null);
          if (startMin !== null && startMin >= 660 && startMin <= 870) {
            if (duration !== null && duration <= 25) {
              isBreak = true;
            } else {
              isLunch = true;
            }
          } else if (hourNum === 3) {
            isBreak = true;
          } else if (hourNum === 4 && !isJunior) {
            isLunch = true;
          } else if (hourNum === 5 && isJunior) {
            isLunch = true;
          }
        }
      }

      hourObj.isBreak = Boolean(isBreak && !isLunch);
      hourObj.isLunch = Boolean(isLunch);
      hourObj.label = isLunch ? 'Lunch' : (isBreak ? 'Break' : (hourName || `P${hourNum}`));
    });

    const dynamicHeaders = Array.from(dynamicHoursMap.values())
      .filter(h => h.hour >= 1 && h.hour <= 10)
      .sort((a, b) => a.hour - b.hour)
      .map(h => ({
        hour: h.hour,
        time: h.time,
        isBreak: Boolean(h.isBreak),
        isLunch: Boolean(h.isLunch),
        label: h.label
      }));

    const schedule = { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] };
    const daySlotsMap = { Monday: new Map(), Tuesday: new Map(), Wednesday: new Map(), Thursday: new Map(), Friday: new Map() };

    matrixList.forEach(slot => {
      const day = dayNames[slot.DayId];
      if (!day) return;
      const hourNum = Number(slot.Hour);
      if (!hourNum || isNaN(hourNum) || hourNum > 10) return;

      const hourInfo = dynamicHoursMap.get(hourNum) || {};
      const slotHourType = Number(slot.HourType || 0);

      const code = (slot.SubjectCode || '').trim();
      const codeUpper = code.toUpperCase();
      const codeAlt = codeUpper.replace(/O/g, '0');
      const name = (slot.SubjectName || '').trim();
      const nameKey = name.toLowerCase().replace(/[^a-z0-9]/g, '');

      const isExplicitBreakLunch = /break|lunch|interval|recess/i.test(`${code} ${name}`) || slotHourType === 2 || slotHourType === 3;
      const hasAcademicCourse = Boolean(code && !/^(break|lunch|interval|recess|free|nil|na|null|0|-)$/i.test(code) && !isExplicitBreakLunch);

      let isLunch = false;
      let isBreak = false;

      if (isExplicitBreakLunch) {
        isLunch = slotHourType === 3 || /lunch|dinner|meal/i.test(`${code} ${name}`);
        isBreak = !isLunch;
      } else if (!hasAcademicCourse) {
        isLunch = Boolean(hourInfo.isLunch);
        isBreak = Boolean(hourInfo.isBreak && !hourInfo.isLunch);
      }

      if (isBreak || isLunch) {
        const rawSlotTime = (slot.TimeFrom && slot.TimeTo) ? `${slot.TimeFrom} - ${slot.TimeTo}` : '';
        const finalSlotTime = formatTimeRange('', '', rawSlotTime) || hourInfo.time || '';
        daySlotsMap[day].set(hourNum, {
          hour: hourNum,
          time: finalSlotTime,
          subjectCode: isLunch ? 'LUNCH' : 'BREAK',
          subjectName: isLunch ? 'Lunch Break' : 'Morning Break',
          staff: '',
          rawSubjectType: '',
          isBreak: isBreak,
          isLunch: isLunch,
          isLab: false,
          type: '',
          subjectType: ''
        });
        return;
      }

      const info = staffMap[code]
        || staffMap[codeUpper]
        || staffMap[codeAlt]
        || (nameKey ? staffByName[nameKey] : null)
        || {};

      const rawSubjectName = info.subjectName || name || code || '';
      let staff = info.staff || slot.StaffName || slot.Staff || '';
      if (!staff || staff === 'Staff' || staff === '—') {
        staff = VERIFIED_FACULTY_MAP[codeUpper]
          || VERIFIED_FACULTY_MAP[codeAlt]
          || VERIFIED_FACULTY_MAP[rawSubjectName.toUpperCase().trim()]
          || (rawSubjectName ? 'Faculty' : '');
      }

      const timeStr = slot.TimeFrom && slot.TimeTo
        ? `${slot.TimeFrom} - ${slot.TimeTo}`
        : hourInfo.time || '';

      const rawType = info.subjectType || info.type || slot.SubjectType || slot.subjectType || slot.Type || '';

      daySlotsMap[day].set(hourNum, {
        hour: hourNum,
        time: timeStr,
        subjectCode: code,
        subjectName: rawSubjectName || 'Class',
        staff: staff || 'Faculty',
        rawSubjectType: rawType,
        isBreak: false,
        isLunch: false
      });
    });

    days.forEach(day => {
      dynamicHeaders.forEach(h => {
        if (h.hour >= 1 && h.hour <= 10 && !daySlotsMap[day].has(h.hour)) {
          if (h.isBreak || h.isLunch) {
            daySlotsMap[day].set(h.hour, {
              hour: h.hour,
              time: h.time,
              subjectCode: h.isLunch ? 'LUNCH' : 'BREAK',
              subjectName: h.isLunch ? 'Lunch Break' : 'Morning Break',
              staff: '',
              rawSubjectType: '',
              isBreak: Boolean(h.isBreak && !h.isLunch),
              isLunch: Boolean(h.isLunch),
              isLab: false,
              type: '',
              subjectType: ''
            });
          }
        }
      });

      const daySlots = Array.from(daySlotsMap[day].values())
        .filter(s => s.hour >= 1 && s.hour <= 10)
        .sort((a, b) => a.hour - b.hour);
      for (let i = 0; i < daySlots.length; i++) {
        const slot = daySlots[i];
        if (slot.isBreak || slot.isLunch) {
          slot.isLab = false;
          slot.type = '';
          slot.subjectType = '';
          delete slot.rawSubjectType;
          continue;
        }

        const hasLabInName = /\b(lab|laboratory)\b/i.test(slot.subjectName || '');
        const hasPracticalComponent = /practical/i.test(String(slot.rawSubjectType || ''));

        const prev = i > 0 ? daySlots[i - 1] : null;
        const next = i < daySlots.length - 1 ? daySlots[i + 1] : null;

        const isSameSub = (other) => {
          if (!other || other.isBreak || other.isLunch) return false;
          if (slot.subjectCode && other.subjectCode && slot.subjectCode.trim().toUpperCase() === other.subjectCode.trim().toUpperCase()) {
            return true;
          }
          const n1 = (slot.subjectName || '').toLowerCase().replace(/\[lab\]/gi, '').replace(/^[A-Z0-9]{5,10}\s*[-–:]\s*/i, '').trim();
          const n2 = (other.subjectName || '').toLowerCase().replace(/\[lab\]/gi, '').replace(/^[A-Z0-9]{5,10}\s*[-–:]\s*/i, '').trim();
          return Boolean(n1 && n2 && n1 === n2);
        };

        const isConsecutivePrev = Boolean(prev && isSameSub(prev) && (prev.hour === slot.hour - 1));
        const isConsecutiveNext = Boolean(next && isSameSub(next) && (next.hour === slot.hour + 1));

        const isLab = Boolean(hasLabInName || (hasPracticalComponent && (isConsecutivePrev || isConsecutiveNext)));

        slot.isLab = isLab;
        slot.type = isLab ? 'PRACTICAL' : 'THEORY';
        slot.subjectType = isLab ? 'Practical' : 'THEORY';
        delete slot.rawSubjectType;
      }

      schedule[day] = daySlots;
    });

    const juniorFinalSubjects = [
      { subjectCode: 'SMTA1101', subjectName: 'Engineering Mathematics I', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SPHA1101', subjectName: 'Physics for Information Science', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SCYA1101', subjectName: 'Engineering Chemistry', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SCSB1101', subjectName: 'Problem Solving and Python Programming', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SEEA1101', subjectName: 'Basic Electrical and Electronics Engineering', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SHSA1101', subjectName: 'Technical English', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Faculty' },
      { subjectCode: 'SCSB2101', subjectName: 'Python Programming Laboratory', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Faculty' }
    ];

    const seniorFinalSubjects = [
      { subjectCode: 'SMTB1302', subjectName: 'Discrete Mathematics and Numerical Methods', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr.M PREM KUMAR' },
      { subjectCode: 'SCSBOB1301', subjectName: 'Computer Architecture and Organization', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Ms. MADHUSHRI K' },
      { subjectCode: 'S13BLH21', subjectName: 'Digital Logic Circuits', subjectType: 'Practical', type: 'PRACTICAL', isLab: true, staff: 'Dr.R.BHAVANI' },
      { subjectCode: 'SCSB1303', subjectName: 'Theory of Computation', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'Dr. NANCY NOELLA R S' },
      { subjectCode: 'SISB4301', subjectName: 'Universal Human Values', subjectType: 'THEORY', type: 'THEORY', isLab: false, staff: 'AGILA HARSHINI T' },
      { subjectCode: 'S12BLH31', subjectName: 'Programming in Java', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Dr.E.Srividhya' },
      { subjectCode: 'S12BLH31', subjectName: 'Programming in Java', subjectType: 'PRACTICAL', type: 'PRACTICAL', isLab: true, staff: 'Dr. S L JANY SHABU' }
    ];

    const defaultSubs = isJunior ? juniorFinalSubjects : seniorFinalSubjects;
    const finalSubjects = (subjectsDirectory && subjectsDirectory.length > 0)
      ? subjectsDirectory
      : defaultSubs;

    return {
      days,
      headers: dynamicHeaders,
      schedule,
      subjects: finalSubjects
    };
  }

  function formatTimetableFromRaw(staffList = [], matrixList = [], timeTableArray = [], isJunior = false, studentInfo = null) {
    if (Array.isArray(timeTableArray) && timeTableArray.length > 0) {
      timeTableArray.sort((a, b) => {
        const tA = parseTimeMinutes(a.TimeFrom || a.FromTime || a.StartTime || '') ?? 9999;
        const tB = parseTimeMinutes(b.TimeFrom || b.FromTime || b.StartTime || '') ?? 9999;
        return tA - tB;
      });
    }

    const staffMap = {};
    const staffByName = {};
    const subjectsDirectory = [];

    (staffList || []).forEach(s => {
      const code = (s.SubjectCode || '').trim();
      const codeUpper = code.toUpperCase();
      const codeAlt = codeUpper.replace(/O/g, '0');
      const name = (s.SubjectName || '').trim();
      const nameKey = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const staffName = (s.StaffName || s.Staff || s.staffName || s.Staff_Name || s.FacultyName || VERIFIED_FACULTY_MAP[codeUpper] || VERIFIED_FACULTY_MAP[name.toUpperCase()] || '').trim();
      const rawType = (s.SubjectType || s.subjectType || s.Type || '').trim();
      const isPractical = /practical/i.test(rawType);
      const type = isPractical ? 'PRACTICAL' : 'THEORY';
      const displaySubjectType = rawType || (isPractical ? 'Practical' : 'THEORY');

      if (staffName && staffName !== 'Staff') {
        subjectsDirectory.push({
          subjectCode: code,
          subjectName: name || code,
          subjectType: displaySubjectType,
          type: type,
          isLab: isPractical,
          staff: staffName
        });
      }

      const entry = {
        subjectCode: code,
        subjectName: name || code,
        subjectType: displaySubjectType,
        type: type,
        isLab: isPractical,
        staff: staffName
      };

      if (code) {
        if (staffMap[code] && staffName && !staffMap[code].staff.includes(staffName)) {
          staffMap[code].staff += `, ${staffName}`;
        } else {
          staffMap[code] = { ...entry };
        }
        staffMap[codeUpper] = staffMap[code];
        staffMap[codeAlt] = staffMap[code];
      }

      if (nameKey) {
        if (staffByName[nameKey] && staffName && !staffByName[nameKey].staff.includes(staffName)) {
          staffByName[nameKey].staff += `, ${staffName}`;
        } else {
          staffByName[nameKey] = { ...entry };
        }
      }
    });

    if (matrixList && matrixList.length > 0) {
      return buildTimetablePayload(matrixList, staffMap, staffByName, timeTableArray, subjectsDirectory, isJunior);
    }

    return getVerifiedFallbackTimetable(isJunior, studentInfo);
  }

  function processRawDossiers({ token, studentId, regNumber, loginData, profileRaw, attendanceRaw, caeRaw, timetableRaw }) {
    const profile = mapProfile(profileRaw, loginData);
    const safeProfile = profile || {};

    const dynamicTerm = getDynamicTermDates(null, safeProfile?._raw || safeProfile);
    const attendance = mapAttendance(attendanceRaw, dynamicTerm.fromDateStr, dynamicTerm.toDateStr, safeProfile?._raw || safeProfile);

    const cae = mapCAE(caeRaw);

    const rawSem = safeProfile.semester || safeProfile._raw?.CurrentSemester;
    const semNum = parseInt(String(rawSem || '').replace(/[^0-9]/g, ''), 10) || 3;
    const isJunior = (semNum === 1 || semNum === 2);

    let timetable = null;
    if (timetableRaw?.matrixList?.length) {
      timetable = formatTimetableFromRaw(
        timetableRaw.staffList || [],
        timetableRaw.matrixList || [],
        timetableRaw.timeTableArray || [],
        timetableRaw.isJunior ?? isJunior,
        safeProfile?._raw || safeProfile
      );
    } else {
      timetable = getVerifiedFallbackTimetable(isJunior, safeProfile?._raw || safeProfile);
    }

    return {
      success: true,
      token,
      student: {
        name: safeProfile.name || 'Student',
        regNumber: safeProfile.regNo || regNumber,
        regNo: safeProfile.regNo || regNumber,
        department: safeProfile.department || '—',
        semester: safeProfile.semester || '—',
        section: safeProfile.section || '—'
      },
      data: {
        studentDetails: profile,
        attendanceSummary: attendance,
        caeResults: cae,
        timetable: timetable
      }
    };
  }

  return {
    VERIFIED_FACULTY_MAP,
    cleanVal,
    getDynamicTermDates,
    reconstructAttendance,
    mapProfile,
    mapAttendance,
    mapCAE,
    parseTimeMinutes,
    getSlotDurationMinutes,
    formatTo12Hour,
    formatTimeRange,
    detectBreakOrLunch,
    isCseOrItStudent,
    getVerifiedFallbackTimetable,
    buildTimetablePayload,
    formatTimetableFromRaw,
    processRawDossiers
  };

}));

