/* Data and rules. Works like a small database inside the browser, with the
   same 8 tables and columns as ELMS-Database.sql. Changes are saved in
   localStorage, so they stay after a page refresh. */
const Store = (() => {
  const KEY = 'elearning-db-v1', SESSION = 'elearning-user';
  const DEMO_PASSWORD = 'Demo1234';            // sample accounts only, see README

  let db;
  const fresh = () => JSON.parse(JSON.stringify(window.ELMS_DATA));
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db) db = fresh();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked: keep in memory */ } }
  function reset() { db = fresh(); save(); logout(); }

  // another tab saved a change: use the newest data here too
  addEventListener('storage', e => { if (e.key !== KEY) return; db = e.newValue ? JSON.parse(e.newValue) : fresh(); if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) render(true); });

  const pad = n => String(n).padStart(2, '0');
  function now() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }

  const all = (table, test) => test ? db[table].filter(test) : db[table].slice();
  const one = (table, test) => db[table].find(test);
  function insert(table, pk, row) {
    row = { [pk]: Math.max(0, ...db[table].map(r => r[pk])) + 1, ...row };
    db[table].push(row); save(); return row;
  }
  function update(row, changes) { Object.assign(row, changes); save(); return row; }
  function remove(table, row) { db[table] = db[table].filter(r => r !== row); save(); }
  function need(ok, message) { if (!ok) throw new Error(message); }
  const text = (v, label, max) => { v = String(v || '').trim(); need(v, `Enter ${label}.`); need(!max || v.length <= max, `Use ${max} characters or fewer for ${label}.`); return v; };

  const user = id => one('users', r => r.user_id === Number(id));
  const course = id => one('courses', r => r.course_id === Number(id));
  const lesson = id => one('lessons', r => r.lesson_id === Number(id));
  const material = id => one('materials', r => r.material_id === Number(id));
  const enrollment = id => one('enrollments', r => r.enrollment_id === Number(id));
  const assessment = id => one('assessments', r => r.assessment_id === Number(id));
  const submission = id => one('submissions', r => r.submission_id === Number(id));

  /* ---------- 1. User Management ---------- */
  // Demo only. A real system checks passwords on a server with bcrypt.
  const demoHash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return 'demo_' + (h >>> 0).toString(16); };
  const passwordOk = (u, p) => u.password_hash.startsWith('sample_hash_') ? p === DEMO_PASSWORD : u.password_hash === demoHash(p);
  const cleanEmail = (v, own) => {
    v = text(v, 'your email', 150).toLowerCase(); need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter an email like name@example.com.');
    need(!one('users', u => u.email.toLowerCase() === v && u !== own), 'This email already has an account.'); return v;
  };
  const cleanPassword = v => { need(String(v || '').length >= 8, 'Use at least 8 characters for the password.'); return demoHash(v); };

  let sessionId = null;
  try { sessionId = Number(sessionStorage.getItem(SESSION)) || null; } catch (e) { /* keep in memory */ }
  const me = () => sessionId ? user(sessionId) || null : null;
  function setSession(id) { sessionId = id; try { id ? sessionStorage.setItem(SESSION, id) : sessionStorage.removeItem(SESSION); } catch (e) { /* keep in memory */ } }
  function login(email, password) {
    const u = one('users', r => r.email.toLowerCase() === String(email || '').trim().toLowerCase());
    need(u && passwordOk(u, password), 'The email or password is not correct.'); setSession(u.user_id); return u;
  }
  function logout() { setSession(null); }
  // A new account is a student (the default in the SQL). An admin can change the role.
  function register(f) {
    const row = { full_name: text(f.full_name, 'your full name', 100), email: cleanEmail(f.email), password_hash: cleanPassword(f.password), role: 'student', created_at: now() };
    const u = insert('users', 'user_id', row); setSession(u.user_id); return u;
  }
  function saveProfile(f) { const u = me(); return update(u, { full_name: text(f.full_name, 'your full name', 100), email: cleanEmail(f.email, u) }); }
  function changePassword(f) { const u = me(); need(passwordOk(u, f.current), 'The current password is not correct.'); return update(u, { password_hash: cleanPassword(f.password) }); }
  function setRole(id, role) {
    const u = user(id); role_('admin'); need(['student', 'teacher', 'admin'].includes(role), 'Choose a role.'); if (u.role === role) return u;
    need(u !== me(), 'You cannot change your own role.');
    need(!one('courses', c => c.teacher_id === u.user_id), `${u.full_name} teaches a course, so the role must stay teacher.`);
    need(!one('enrollments', e => e.student_id === u.user_id), `${u.full_name} has course requests, so the role must stay student.`);
    return update(u, { role });
  }
  function role_(name) { need(me() && me().role === name, `Only ${name === 'admin' ? 'an admin' : 'a ' + name} can do this.`); }

  /* ---------- 2. Course Management ---------- */
  const lessonsOf = id => all('lessons', l => l.course_id === Number(id)).sort((a, b) => a.lesson_order - b.lesson_order);
  const materialsOf = id => all('materials', m => m.lesson_id === Number(id));
  const assessmentsOf = id => all('assessments', a => a.course_id === Number(id));
  const teaches = c => !!c && !!me() && me().role === 'teacher' && c.teacher_id === me().user_id;
  const own = c => { need(teaches(c), 'Only the teacher of this course can change it.'); return c; };

  function saveCourse(id, f) {
    role_('teacher'); const row = { title: text(f.title, 'a course title', 150), description: String(f.description || '').trim() };
    return id ? update(own(course(id)), row) : insert('courses', 'course_id', { teacher_id: me().user_id, ...row, created_at: now() });
  }
  function saveLesson(courseId, id, f) {
    own(course(courseId)); const row = { title: text(f.title, 'a lesson title', 150), content: String(f.content || '').trim() };
    return id ? update(lesson(id), row) : insert('lessons', 'lesson_id', { course_id: Number(courseId), ...row, lesson_order: Math.max(0, ...lessonsOf(courseId).map(l => l.lesson_order)) + 1 });
  }
  function moveLesson(id, step) {
    const l = lesson(id); own(course(l.course_id)); const list = lessonsOf(l.course_id), other = list[list.indexOf(l) + step]; if (!other) return;
    const o = l.lesson_order; update(l, { lesson_order: other.lesson_order }); update(other, { lesson_order: o });
  }
  // Same as the foreign keys in the SQL: a row that is still used cannot be deleted.
  function deleteLesson(id) {
    const l = lesson(id); own(course(l.course_id));
    need(!materialsOf(id).length, 'Delete the materials in this lesson first.');
    need(!one('progress', p => p.lesson_id === l.lesson_id), 'A student has completed this lesson, so it cannot be deleted.'); remove('lessons', l);
  }
  function addMaterial(lessonId, f) {
    own(course(lesson(lessonId).course_id)); const url = text(f.file_url, 'the file link', 255);
    need(/^(https?:\/\/|\/files\/)\S+$/i.test(url), 'Start the link with https:// or /files/ and leave out spaces.');
    return insert('materials', 'material_id', { lesson_id: Number(lessonId), file_name: text(f.file_name, 'a file name', 150), file_url: url, uploaded_at: now() });
  }
  function deleteMaterial(id) { const m = material(id); own(course(lesson(m.lesson_id).course_id)); remove('materials', m); }

  /* ---------- 3. Enrollment Management ---------- */
  const request = (studentId, courseId) => one('enrollments', e => e.student_id === Number(studentId) && e.course_id === Number(courseId));
  const isIn = (studentId, courseId) => (request(studentId, courseId) || {}).status === 'approved';
  const classList = courseId => all('enrollments', e => e.course_id === Number(courseId) && e.status === 'approved').map(e => user(e.student_id)).sort((a, b) => a.full_name.localeCompare(b.full_name));
  const coursesOf = studentId => all('courses', c => isIn(studentId, c.course_id));
  function requestCourse(courseId) {
    role_('student'); need(!request(me().user_id, courseId), 'You already asked for this course.');
    return insert('enrollments', 'enrollment_id', { student_id: me().user_id, course_id: Number(courseId), approved_by: null, status: 'pending', requested_at: now() });
  }
  function decide(id, status) { role_('admin'); need(['approved', 'rejected'].includes(status), 'Choose approve or reject.'); return update(enrollment(id), { status, approved_by: me().user_id }); }

  /* ---------- 4. Assessment Management ---------- */
  const submissionOf = (studentId, assessmentId) => one('submissions', s => s.student_id === Number(studentId) && s.assessment_id === Number(assessmentId));
  const submissionsFor = assessmentId => all('submissions', s => s.assessment_id === Number(assessmentId));
  const isLate = s => { const a = assessment(s.assessment_id); return !!a.due_date && s.submitted_at > a.due_date; };
  function saveAssessment(courseId, id, f) {
    own(course(courseId)); const max = Number(f.max_score);
    need(['quiz', 'assignment'].includes(f.type), 'Choose quiz or assignment.'); need(f.max_score !== '' && max > 0 && max <= 999.99, 'Enter a maximum score between 1 and 999.');
    const row = { title: text(f.title, 'a title', 150), type: f.type, questions: text(f.questions, 'the questions or instructions'), max_score: max, due_date: f.due_date ? f.due_date.replace('T', ' ').slice(0, 16) + ':00' : null };
    if (!id) return insert('assessments', 'assessment_id', { course_id: Number(courseId), ...row });
    const top = Math.max(0, ...submissionsFor(id).map(s => s.score || 0)); need(max >= top, `A student already has ${top}, so the maximum score cannot be lower.`);
    return update(assessment(id), row);
  }
  function deleteAssessment(id) { const a = assessment(id); own(course(a.course_id)); need(!submissionsFor(id).length, 'A student has submitted work, so this cannot be deleted.'); remove('assessments', a); }
  function submitWork(assessmentId, answer) {
    role_('student'); const a = assessment(assessmentId); need(isIn(me().user_id, a.course_id), 'You can submit work after an admin approves your course request.');
    need(!submissionOf(me().user_id, a.assessment_id), 'You already submitted this work.');
    return insert('submissions', 'submission_id', { assessment_id: a.assessment_id, student_id: me().user_id, answer: text(answer, 'your answer'), score: null, feedback: null, status: 'submitted', submitted_at: now() });
  }
  function gradeWork(id, f) {
    const s = submission(id), a = assessment(s.assessment_id); own(course(a.course_id)); need(s.status !== 'published', 'This grade is published. Take it back before you change it.');
    const score = Number(f.score); need(String(f.score).trim() !== '' && score >= 0 && score <= a.max_score, `Enter a score from 0 to ${a.max_score}.`);
    return update(s, { score: Math.round(score * 100) / 100, feedback: String(f.feedback || '').trim() || null, status: 'graded' });
  }
  function publishGrade(id, publish) {
    const s = submission(id); own(course(assessment(s.assessment_id).course_id)); need(s.score != null, 'Grade this work before you publish it.');
    return update(s, { status: publish ? 'published' : 'graded' });
  }

  /* ---------- 5. Progress & Report Management ---------- */
  const isDone = (studentId, lessonId) => !!one('progress', p => p.student_id === Number(studentId) && p.lesson_id === Number(lessonId));
  function setDone(lessonId, done) {
    role_('student'); const l = lesson(lessonId); need(isIn(me().user_id, l.course_id), 'You can complete lessons after an admin approves your course request.');
    const p = one('progress', r => r.student_id === me().user_id && r.lesson_id === l.lesson_id);
    if (done && !p) insert('progress', 'progress_id', { student_id: me().user_id, lesson_id: l.lesson_id, completed_at: now() });
    if (!done && p) remove('progress', p);
  }
  const round1 = n => Math.round(n * 10) / 10;
  const mean = list => list.length ? round1(list.reduce((a, b) => a + b, 0) / list.length) : null;
  function progress(studentId, courseId) {
    const lessons = lessonsOf(courseId), done = lessons.filter(l => isDone(studentId, l.lesson_id)).length;
    return { done, total: lessons.length, percent: lessons.length ? round1(done / lessons.length * 100) : 0 };
  }
  // Published grades only: total score divided by total maximum score
  function result(studentId, courseId) {
    const marks = assessmentsOf(courseId).map(a => ({ a, s: submissionOf(studentId, a.assessment_id) })).filter(x => x.s && x.s.status === 'published');
    const max = marks.reduce((n, x) => n + x.a.max_score, 0); return marks.length ? round1(marks.reduce((n, x) => n + x.s.score, 0) / max * 100) : null;
  }
  const classReport = courseId => classList(courseId).map(u => ({ user: u, progress: progress(u.user_id, courseId), result: result(u.user_id, courseId),
    submitted: assessmentsOf(courseId).filter(a => submissionOf(u.user_id, a.assessment_id)).length }));
  const schoolReport = () => all('courses').map(c => { const rows = classReport(c.course_id);
    return { course: c, teacher: user(c.teacher_id), students: rows.length, progress: mean(rows.map(r => r.progress.percent)), result: mean(rows.map(r => r.result).filter(r => r != null)) }; });

  return { DEMO_PASSWORD, reset, all, me, login, logout, register, saveProfile, changePassword, setRole, user, course, lesson, material, enrollment, assessment, submission,
    lessonsOf, materialsOf, assessmentsOf, teaches, saveCourse, saveLesson, moveLesson, deleteLesson, addMaterial, deleteMaterial,
    request, isIn, classList, coursesOf, requestCourse, decide, submissionOf, submissionsFor, isLate, saveAssessment, deleteAssessment, submitWork, gradeWork, publishGrade,
    isDone, setDone, progress, result, classReport, schoolReport, mean };
})();
