/* Data layer. Works like a small in-browser database that uses the same
   tables, columns and rules as ELMS-Database.sql. Changes are saved in
   localStorage, so they survive a page refresh. */
const Store = (() => {
  const KEY = 'elms-db-v2', SESSION = 'elms-user';
  const DEFAULT_PASSWORD = 'Setec@123';           // demo only, see README
  const NOW = '2026-12-28 09:00:00';              // fixed demo date
  const TODAY = NOW.slice(0, 10);

  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
    if (!db) { db = JSON.parse(JSON.stringify(window.ELMS_DATA)); db.passwords = {}; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked: keep in memory */ } }
  load();

  const all = (table, test) => test ? db[table].filter(test) : db[table];
  const one = (table, test) => db[table].find(test);
  const byId = (table, column, id) => one(table, r => r[column] === Number(id));

  function insert(table, row, pk) {
    if (pk) row = { [pk]: Math.max(0, ...db[table].map(r => r[pk])) + 1, ...row };
    db[table].push(row); save(); return row;
  }
  function update(row, changes) { Object.assign(row, changes); save(); return row; }
  function remove(table, row) { db[table] = db[table].filter(r => r !== row); save(); }

  /* ---- lookups that join tables ---- */
  const user = id => byId('user_account', 'user_id', id);
  const student = id => byId('student', 'student_id', id);
  const classOf = id => byId('class_group', 'class_id', id);
  const room = id => byId('room', 'room_id', id);

  function offering(id) {
    const o = byId('course_offering', 'offering_id', id);
    if (!o) return null;
    return { ...o, course: byId('course', 'course_id', o.course_id), teacher: user(o.teacher_id),
             semester: byId('semester', 'semester_id', o.semester_id), class_group: classOf(o.class_id) };
  }
  const enrollments = studentId => all('enrollment', e => e.student_id === studentId)
    .map(e => ({ ...e, offering: offering(e.offering_id), grade: grade(e.enrollment_id) }));

  function progress(enrollmentId, offeringId) {
    const lessons = all('lesson', l => l.offering_id === offeringId && l.published_on <= TODAY);
    const done = lessons.filter(l => one('lesson_progress', p => p.enrollment_id === enrollmentId && p.lesson_id === l.lesson_id));
    return { total: lessons.length, done: done.length, percent: lessons.length ? Math.round(done.length / lessons.length * 100) : 0 };
  }

  /* Same rule as the SQL view v_course_grade */
  const letter = t => t == null ? null : t >= 85 ? 'A' : t >= 80 ? 'B+' : t >= 70 ? 'B' : t >= 65 ? 'C+' : t >= 50 ? 'C' : 'F';
  const POINTS = { A: 4, 'B+': 3.5, B: 3, 'C+': 2.5, C: 2, F: 0 };
  function grade(enrollmentId) {
    const g = { midterm: null, final: null, re_exam: null, total: null };
    all('exam_result', r => r.enrollment_id === enrollmentId).forEach(r => {
      const x = byId('exam', 'exam_id', r.exam_id);
      if (x.results_published) g[{ Midterm: 'midterm', Final: 'final', 'Re-exam': 're_exam' }[x.exam_type]] = r.score;
    });
    const last = g.re_exam ?? g.final;
    if (g.midterm != null && last != null) g.total = Math.round((g.midterm * 0.4 + last * 0.6) * 100) / 100;
    g.letter = letter(g.total);
    return g;
  }
  function gpa(list) {
    const graded = list.filter(e => e.grade.letter);
    const credits = graded.reduce((s, e) => s + e.offering.course.credits, 0);
    return credits ? (graded.reduce((s, e) => s + POINTS[e.grade.letter] * e.offering.course.credits, 0) / credits).toFixed(2) : '–';
  }

  /* ---- attendance (Function 4.0). Same rules as the SQL triggers and v_attendance_summary ---- */
  const sessionNo = s => s.start_time < '09:00:00' ? 1 : s.start_time < '12:00:00' ? 2 : 3;
  const leaveCovers = (l, day, s) => l.status === 'Approved' && l.leave_date === day && (l.leave_session === 'Full day' || l.leave_session.includes(sessionNo(s)));
  const approvedLeave = (studentId, day, s) => one('leave_request', l => l.student_id === studentId && leaveCovers(l, day, s));
  function saveAttendance(enrollmentId, s, day, status, teacherId) {
    const leave = ['Absent', 'Excused'].includes(status) ? approvedLeave(byId('enrollment', 'enrollment_id', enrollmentId).student_id, day, s) : null;
    const values = { status: leave ? 'Excused' : status === 'Excused' ? 'Absent' : status, leave_id: leave ? leave.leave_id : null, recorded_by: teacherId, recorded_at: NOW };
    const old = one('attendance', a => a.enrollment_id === enrollmentId && a.schedule_id === s.schedule_id && a.session_date === day);
    return old ? update(old, values) : insert('attendance', { enrollment_id: enrollmentId, schedule_id: s.schedule_id, session_date: day, ...values }, 'attendance_id');
  }
  /* leave approved after the class: excuse the absences already recorded */
  function excuseAbsences(l) {
    const mine = all('enrollment', e => e.student_id === l.student_id).map(e => e.enrollment_id);
    all('attendance', a => a.status === 'Absent' && mine.includes(a.enrollment_id) && leaveCovers(l, a.session_date, byId('class_schedule', 'schedule_id', a.schedule_id)))
      .forEach(a => update(a, { status: 'Excused', leave_id: l.leave_id }));
  }
  function attendance(enrollmentIds) {
    const rows = all('attendance', a => enrollmentIds.includes(a.enrollment_id)), n = s => rows.filter(a => a.status === s).length;
    const r = { rows, sessions: rows.length, present: n('Present'), late: n('Late'), absent: n('Absent'), excused: n('Excused') }, counted = r.sessions - r.excused;
    r.rate = counted ? Math.round((r.present + r.late) * 1000 / counted) / 10 : null; return r;
  }
  /* every class of an offering from the semester start until today */
  function classDates(o) {
    const list = [];
    all('class_schedule', s => s.offering_id === o.offering_id).forEach(s => {
      const d = new Date(o.semester.start_date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + (s.day_of_week - (d.getUTCDay() || 7) + 7) % 7);
      for (let day; (day = d.toISOString().slice(0, 10)) <= TODAY && day <= o.semester.end_date; d.setUTCDate(d.getUTCDate() + 7)) list.push({ day, s, o });
    });
    return list;
  }

  function announcements(u) {
    const classId = u.role === 'Student' ? student(u.user_id).class_id : null;
    return all('announcement', a => u.role !== 'Student' || !a.class_id || a.class_id === classId)
      .sort((a, b) => b.is_pinned - a.is_pinned || b.published_at.localeCompare(a.published_at) || b.announcement_id - a.announcement_id);
  }
  const notify = (userId, message, page) =>
    insert('notification', { user_id: userId, message, link_page: page, is_read: 0, created_at: NOW }, 'notification_id');

  /* ---- account and session (Function 1.0) ---- */
  const passwordOf = id => db.passwords[id] || DEFAULT_PASSWORD;
  function login(loginId, password) {
    const u = one('user_account', a => a.login_id.toLowerCase() === loginId.trim().toLowerCase());
    if (!u || passwordOf(u.user_id) !== password) return { error: 'The ID or password is not correct. Check both and try again.' };
    if (!u.is_active) return { error: 'This account is not active. Please contact the Academic Office.' };
    sessionStorage.setItem(SESSION, u.user_id); return { user: u };
  }
  const current = () => user(sessionStorage.getItem(SESSION));
  const logout = () => sessionStorage.removeItem(SESSION);
  const setPassword = (id, value, mustChange = 0) => { db.passwords[id] = value; update(user(id), { must_change_password: mustChange }); };
  const reset = () => { localStorage.removeItem(KEY); load(); };

  return { NOW, TODAY, DEFAULT_PASSWORD, all, one, byId, insert, update, remove, user, student, classOf, room, offering,
           enrollments, progress, grade, gpa, sessionNo, approvedLeave, saveAttendance, excuseAbsences, attendance, classDates, announcements, notify, login, current, logout, passwordOf, setPassword, reset };
})();
