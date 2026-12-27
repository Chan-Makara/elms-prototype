/* Academic Office pages */
(() => {
  const { esc, head, card, badge, button, table, field, form, stat, empty, date, dateTime, time, weekday } = UI;
  const P = Pages['Academic Office'];
  const hidden = id => `<input type="hidden" name="id" value="${id}">`;
  const offerings = () => Store.all('course_offering').map(o => Store.offering(o.offering_id)).filter(o => o.semester.end_date >= Store.TODAY);
  const offeringName = o => `${o.course.title} (${o.class_group.class_code})`;
  const studentUser = r => Store.user(Store.byId('enrollment', 'enrollment_id', r.enrollment_id).student_id);

  P.dashboard = u => {
    const pending = Store.all('leave_request', l => l.status === 'Pending'), open = Store.all('exam', x => !x.results_published);
    return head(`Hello, ${u.full_name}`, `${weekday(Store.TODAY)}, ${date(Store.TODAY)}`) +
      `<div class="stats">${stat('Active students', Store.all('student', s => s.study_status === 'Active' && Store.user(s.student_id).is_active).length, 'in all classes', '#/students')}${stat('Pending leave requests', pending.length, 'waiting for a decision', '#/leave')}${stat('Unpublished exams', open.length, 'scheduled or being marked', '#/exams')}${stat('Course offerings', offerings().length, 'this semester', '#/offerings')}</div>
      <div class="grid split">${card('Leave requests to review', pending.length ? `<ul class="rows">${pending.map(l => `<li><div><a href="#/leave">${esc(Store.user(l.student_id).full_name)}</a><small>${esc(l.reason)}</small></div><small class="end">${date(l.leave_date)}</small></li>`).join('')}</ul>` : empty('Nothing to review', 'New leave requests appear here.'))}
      ${card('Upcoming exams', `<ul class="rows">${open.slice().sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, 5).map(x => `<li><div><a href="#/exams">${esc(Store.offering(x.offering_id).course.title)}</a><small>${dateTime(x.starts_at)}, ${esc(Store.room(x.room_id).room_code)}</small></div>${badge(x.exam_type)}</li>`).join('')}</ul>`)}</div>`;
  };

  /* ---- accounts and enrollment (Function 1.0) ---- */
  P.students = () => head('Student Accounts', 'Students cannot register themselves. Create their accounts here.', button('Create student account', 'data-action="newStudent"', 'primary', 'plus')) +
    card('Students', table([['Student ID', s => esc(Store.user(s.student_id).login_id)], ['Name', s => `<strong>${esc(Store.user(s.student_id).full_name)}</strong>`], ['Class', s => esc(Store.classOf(s.class_id).class_code)], ['Courses now', s => Store.all('enrollment', e => e.student_id === s.student_id && e.status === 'Enrolled').length, 'num'], ['Account', s => { const a = Store.user(s.student_id); return !a.is_active ? badge('Inactive') : a.must_change_password ? badge('First login pending', 'warn') : badge('Active'); }],
      ['', s => `<div class="row-actions">${button('Enroll', `data-action="enroll" data-id="${s.student_id}"`, 'quiet')}${button('Reset password', `data-action="resetPassword" data-id="${s.student_id}"`, 'quiet')}${button(Store.user(s.student_id).is_active ? 'Deactivate' : 'Activate', `data-action="toggleAccount" data-id="${s.student_id}"`, 'quiet')}</div>`]], Store.all('student'), 'Students'));

  const nextId = () => 'S' + (Math.max(...Store.all('user_account', a => /^S\d+$/.test(a.login_id)).map(a => Number(a.login_id.slice(1)))) + 1);
  Actions.newStudent = () => UI.modal('Create student account', form('student', field('Student ID', 'login_id', { value: nextId(), attrs: 'maxlength="20"' }) + field('Full name', 'full_name', { attrs: 'maxlength="100"' }) + field('Email', 'email', { type: 'email' }) + field('Phone', 'phone', { type: 'tel', required: false }) + field('Gender', 'gender', { options: [['M', 'Male'], ['F', 'Female']] }) + field('Date of birth', 'date_of_birth', { type: 'date', attrs: `max="${Store.TODAY}"` }) + field('Class', 'class_id', { options: Store.all('class_group').map(c => [c.class_id, c.class_code]) }), 'Create account'));
  Forms.student = d => {
    const id = d.login_id.trim(), email = d.email.trim();
    if (Store.one('user_account', a => a.login_id.toLowerCase() === id.toLowerCase())) return 'This student ID is already used.';
    if (Store.one('user_account', a => a.email === email)) return 'Another account already uses this email.';
    const classId = Number(d.class_id);
    const u = Store.insert('user_account', { login_id: id, role: 'Student', full_name: d.full_name.trim(), email, phone: d.phone.trim() || null, must_change_password: 1, is_active: 1, created_by: App.user.user_id, created_at: Store.NOW }, 'user_id');
    Store.insert('student', { student_id: u.user_id, class_id: classId, gender: d.gender, date_of_birth: d.date_of_birth, admitted_on: Store.TODAY, study_status: 'Active' });
    offerings().filter(o => o.class_id === classId).forEach(o => enroll(u.user_id, o.offering_id));
    App.done('Account created'); UI.modal('Account created', `<p>Give these details to <strong>${esc(u.full_name)}</strong>:</p><dl class="facts"><div><dt>Student ID</dt><dd>${esc(u.login_id)}</dd></div><div><dt>First password</dt><dd>${Store.DEFAULT_PASSWORD}</dd></div></dl><p class="muted">The student must choose a new password at the first login. They are enrolled in the current courses of their class.</p>`);
  };
  const enroll = (studentId, offeringId) => {
    const e = Store.insert('enrollment', { student_id: studentId, offering_id: offeringId, enrolled_on: Store.TODAY, status: 'Enrolled' }, 'enrollment_id');
    Store.all('exam', x => x.offering_id === offeringId && !x.results_published && x.exam_type !== 'Re-exam').forEach(x => addCandidate(x.exam_id, e.enrollment_id));
  };
  const addCandidate = (examId, enrollmentId) => Store.insert('exam_result', { exam_id: examId, enrollment_id: enrollmentId, seat_no: Math.max(0, ...Store.all('exam_result', r => r.exam_id === examId).map(r => r.seat_no)) + 1, score: null });

  Actions.enroll = el => {
    const id = Number(el.dataset.id), free = offerings().filter(o => !Store.one('enrollment', e => e.student_id === id && e.offering_id === o.offering_id));
    UI.modal(`Enroll ${Store.user(id).full_name}`, free.length ? form('enroll', hidden(id) + field('Course', 'offering_id', { options: free.map(o => [o.offering_id, offeringName(o)]) }), 'Enroll student') : empty('No course to add', 'This student is already enrolled in every current course.'));
  };
  Forms.enroll = d => { enroll(Number(d.id), Number(d.offering_id)); Store.notify(Number(d.id), `You were enrolled in ${Store.offering(d.offering_id).course.title}.`, 'courses'); App.done('Student enrolled'); };
  Actions.resetPassword = el => { const u = Store.user(el.dataset.id); Store.setPassword(u.user_id, Store.DEFAULT_PASSWORD, 1); App.render(); UI.modal('Password reset', `<p>${esc(u.full_name)} can log in with <strong>${Store.DEFAULT_PASSWORD}</strong> and must then choose a new password.</p>`); };
  Actions.toggleAccount = el => { const u = Store.user(el.dataset.id); Store.update(u, { is_active: u.is_active ? 0 : 1 }); App.render(); UI.toast(u.is_active ? 'Account activated' : 'Account deactivated'); };

  /* ---- offerings and timetable (Function 2.0) ---- */
  P.offerings = () => head('Course Offerings', 'Assign courses, teachers and class times for this semester.', button('New offering', 'data-action="newOffering"', 'primary', 'plus')) +
    card('This semester', table([['Course', o => `<strong>${esc(o.course.title)}</strong>`], ['Class', o => esc(o.class_group.class_code)], ['Teacher', o => esc(o.teacher.full_name)], ['Class times', o => Store.all('class_schedule', s => s.offering_id === o.offering_id).map(s => `${UI.DAYS[s.day_of_week].slice(0, 3)} ${time(s.start_time)}, ${esc(Store.room(s.room_id).room_code)}`).join('<br>') || '–'], ['Students', o => Store.all('enrollment', e => e.offering_id === o.offering_id).length, 'num'], ['', o => button('Add class time', `data-action="newSchedule" data-id="${o.offering_id}"`, 'quiet')]], offerings(), 'Course offerings'));
  const teachers = () => Store.all('user_account', a => a.role === 'Teacher').map(t => [t.user_id, t.full_name]);
  Actions.newOffering = () => UI.modal('New course offering', form('offering', field('Course', 'course_id', { options: Store.all('course').map(c => [c.course_id, `${c.course_code} ${c.title}`]) }) + field('Class', 'class_id', { options: Store.all('class_group').map(c => [c.class_id, c.class_code]) }) + field('Teacher', 'teacher_id', { options: teachers() }) + field('Telegram group link', 'telegram_url', { type: 'url', required: false, attrs: 'pattern="https://.*"', hint: 'Optional. Starts with https://' }), 'Create offering'));
  Forms.offering = d => {
    const semester = Store.one('semester', s => s.start_date <= Store.TODAY && s.end_date >= Store.TODAY), row = { course_id: Number(d.course_id), class_id: Number(d.class_id), semester_id: semester.semester_id, teacher_id: Number(d.teacher_id), telegram_url: d.telegram_url.trim() || null };
    if (Store.one('course_offering', o => o.course_id === row.course_id && o.class_id === row.class_id && o.semester_id === row.semester_id)) return 'This class already has this course in the current semester.';
    const o = Store.insert('course_offering', row, 'offering_id'); Store.all('student', s => s.class_id === row.class_id).forEach(s => enroll(s.student_id, o.offering_id)); App.done('Offering created and class enrolled');
  };
  const rooms = () => Store.all('room').map(r => [r.room_id, `${r.room_code}, ${r.building} (${r.capacity} seats)`]);
  Actions.newSchedule = el => UI.modal(`Class time: ${Store.offering(el.dataset.id).course.title}`, form('schedule', hidden(el.dataset.id) + field('Day', 'day', { options: [1, 2, 3, 4, 5].map(d => [d, UI.DAYS[d]]) }) + field('Start', 'start', { type: 'time', value: '13:30' }) + field('End', 'end', { type: 'time', value: '15:00' }) + field('Room', 'room', { options: rooms() }), 'Add class time'));
  Forms.schedule = d => {
    if (d.end <= d.start) return 'The end time must be after the start time.';
    const o = Store.offering(d.id);
    const clash = Store.all('class_schedule', s => s.day_of_week === Number(d.day) && s.start_time.slice(0, 5) < d.end && s.end_time.slice(0, 5) > d.start).map(s => ({ s, other: Store.offering(s.offering_id) })).filter(c => c.other.semester_id === o.semester_id).find(c => c.s.room_id === Number(d.room) || c.other.class_id === o.class_id || c.other.teacher_id === o.teacher_id);
    if (clash) return `This time clashes with ${clash.other.course.title} (same ${clash.s.room_id === Number(d.room) ? 'room' : clash.other.class_id === o.class_id ? 'class' : 'teacher'}).`;
    Store.insert('class_schedule', { offering_id: o.offering_id, room_id: Number(d.room), day_of_week: Number(d.day), start_time: d.start + ':00', end_time: d.end + ':00' }, 'schedule_id'); App.done('Class time added');
  };

  /* ---- exams, results, re-exams (Function 3.0) ---- */
  P.exams = () => {
    const list = Store.all('exam', x => !x.results_published).sort((a, b) => a.starts_at.localeCompare(b.starts_at)), marked = x => Store.all('exam_result', r => r.exam_id === x.exam_id && r.score != null).length, total = x => Store.all('exam_result', r => r.exam_id === x.exam_id).length;
    const failed = Store.all('enrollment').map(e => ({ e, g: Store.grade(e.enrollment_id) })).filter(r => r.g.letter === 'F');
    return head('Examinations', 'Schedule exams, publish results and manage re-exams.', button('Schedule exam', 'data-action="newExam"', 'primary', 'plus')) +
      card('Scheduled exams', table([['Course', x => `<strong>${esc(offeringName(Store.offering(x.offering_id)))}</strong>`], ['Type', x => badge(x.exam_type)], ['Date', x => dateTime(x.starts_at)], ['Room', x => esc(Store.room(x.room_id).room_code)], ['Marked', x => `${marked(x)} / ${total(x)}`, 'num'], ['', x => marked(x) === total(x) && total(x) ? button('Publish results', `data-action="publish" data-id="${x.exam_id}"`) : '<span class="muted">Waiting for scores</span>']], list, 'Scheduled exams')) +
      card('Students who need a re-exam', failed.length ? table([['Student', r => `<strong>${esc(Store.user(r.e.student_id).full_name)}</strong>`], ['Course', r => esc(Store.offering(r.e.offering_id).course.title)], ['Total', r => r.g.total, 'num'], ['Re-exam', r => { const x = Store.one('exam', q => q.offering_id === r.e.offering_id && q.exam_type === 'Re-exam'); return x ? `${dateTime(x.starts_at)}, ${esc(Store.room(x.room_id).room_code)}` : badge('Not scheduled', 'warn'); }]], failed, 'Re-exam list') : empty('No re-exams needed', 'Students with a published total under 50 appear here.'));
  };
  Actions.newExam = () => UI.modal('Schedule exam', form('exam', field('Course', 'offering_id', { options: Store.all('course_offering').map(o => Store.offering(o.offering_id)).reverse().map(o => [o.offering_id, offeringName(o)]) }) + field('Type', 'type', { options: ['Midterm', 'Final', 'Re-exam'], value: 'Final' }) + field('Date', 'date', { type: 'date', attrs: `min="${Store.TODAY}"` }) + field('Start', 'start', { type: 'time', value: '08:00' }) + field('Minutes', 'minutes', { type: 'number', value: 90, attrs: 'min="30" max="240"' }) + field('Room', 'room', { options: rooms() }), 'Schedule exam'));
  Forms.exam = d => {
    const id = Number(d.offering_id), starts = `${d.date} ${d.start}:00`, end = (s, m) => new Date(s.replace(' ', 'T')).getTime() + m * 6e4, begin = s => end(s, 0);
    if (Store.one('exam', x => x.offering_id === id && x.exam_type === d.type)) return `This course already has a ${d.type.toLowerCase()} exam.`;
    if (Store.one('exam', x => x.room_id === Number(d.room) && begin(x.starts_at) < end(starts, Number(d.minutes)) && end(x.starts_at, x.duration_minutes) > begin(starts))) return 'Another exam uses this room at the same time.';
    const candidates = Store.all('enrollment', e => e.offering_id === id && e.status !== 'Dropped' && (d.type !== 'Re-exam' || Store.grade(e.enrollment_id).letter === 'F'));
    if (!candidates.length) return d.type === 'Re-exam' ? 'No student needs a re-exam in this course.' : 'No student is enrolled in this course.';
    if (candidates.length > Store.room(d.room).capacity) return 'This room has too few seats.';
    const x = Store.insert('exam', { offering_id: id, room_id: Number(d.room), exam_type: d.type, starts_at: starts, duration_minutes: Number(d.minutes), results_published: 0 }, 'exam_id');
    candidates.forEach(e => { addCandidate(x.exam_id, e.enrollment_id); Store.notify(e.student_id, `${d.type} exam scheduled: ${Store.offering(id).course.title}, ${date(starts)}.`, 'exams'); }); App.done('Exam scheduled');
  };
  Actions.publish = el => { const x = Store.byId('exam', 'exam_id', el.dataset.id); Store.update(x, { results_published: 1 }); Store.all('exam_result', r => r.exam_id === x.exam_id).forEach(r => Store.notify(studentUser(r).user_id, `${x.exam_type} result published: ${Store.offering(x.offering_id).course.title}.`, 'results')); App.render(); UI.toast('Results published'); };

  /* ---- certificates (Function 3.0) ---- */
  P.certificates = () => head('Certificates', 'Track which certificates are ready and which have been collected.', button('Issue certificate', 'data-action="newCertificate"', 'primary', 'plus')) + card('Certificates', table([['Student', c => `<strong>${esc(Store.user(c.student_id).full_name)}</strong>`], ['Type', c => esc(c.certificate_type)], ['Number', c => esc(c.certificate_no || '–')], ['Issued', c => date(c.issued_on)], ['Status', c => badge(c.status)], ['', c => c.status === 'Ready' ? button('Mark collected', `data-action="collect" data-id="${c.certificate_id}"`, 'quiet') : '']], Store.all('certificate'), 'Certificates'));
  Actions.collect = el => { Store.update(Store.byId('certificate', 'certificate_id', el.dataset.id), { status: 'Collected' }); App.render(); UI.toast('Certificate marked as collected'); };
  Actions.newCertificate = () => UI.modal('Issue Foundation Year certificate', form('certificate', field('Student', 'student_id', { options: Store.all('student').map(s => [s.student_id, `${Store.user(s.student_id).login_id} ${Store.user(s.student_id).full_name}`]) }), 'Issue certificate'));
  Forms.certificate = d => {
    const id = Number(d.student_id), type = 'Foundation Year', old = Store.one('certificate', c => c.student_id === id && c.certificate_type === type);
    if (old && old.status !== 'Not Eligible') return 'This student already has a Foundation Year certificate.';
    const year1 = Store.enrollments(id).filter(e => e.offering.course.study_year === 1);
    if (!year1.length || year1.some(e => !e.grade.letter || e.grade.letter === 'F')) return 'This student has not passed every Year 1 course.';
    const last = Math.max(0, ...Store.all('certificate', c => /^FY-/.test(c.certificate_no || '')).map(c => Number(c.certificate_no.split('-')[2])));
    const v = { certificate_no: `FY-${Store.TODAY.slice(0, 4)}-${String(last + 1).padStart(4, '0')}`, status: 'Ready', issued_by: App.user.user_id, issued_on: Store.TODAY };
    old ? Store.update(old, v) : Store.insert('certificate', { student_id: id, certificate_type: type, ...v }, 'certificate_id'); Store.notify(id, 'Your Foundation Year certificate is ready to collect.', 'certificates'); App.done('Certificate issued');
  };

  /* ---- attendance report (Function 4.0) ---- */
  P.attendance = () => {
    const ids = offerings().map(o => o.offering_id), rows = Store.all('student').map(s => ({ s, u: Store.user(s.student_id), t: Store.attendance(Store.all('enrollment', e => e.student_id === s.student_id && ids.includes(e.offering_id)).map(e => e.enrollment_id)) })).sort((a, b) => (a.t.rate ?? 101) - (b.t.rate ?? 101) || a.u.full_name.localeCompare(b.u.full_name));
    const missed = rows.flatMap(r => r.t.rows.filter(a => ['Absent', 'Excused'].includes(a.status)).map(a => ({ a, u: r.u }))).sort((x, y) => y.a.session_date.localeCompare(x.a.session_date)).slice(0, 10);
    return head('Attendance', `This semester, lowest rate first. Below ${UI.LOW_ATTENDANCE}% is marked Low.`) +
      card('By student', table([['Student ID', r => esc(r.u.login_id)], ['Name', r => `<strong>${esc(r.u.full_name)}</strong>`], ['Class', r => esc(Store.classOf(r.s.class_id).class_code)], ['Classes', r => r.t.sessions, 'num'], ['Late', r => r.t.late, 'num'], ['Absent', r => r.t.absent, 'num'], ['Excused', r => r.t.excused, 'num'], ['Rate', r => UI.rate(r.t.rate)]], rows, 'Attendance by student')) +
      card('Latest absences', missed.length ? table([['Date', x => date(x.a.session_date)], ['Student', x => esc(x.u.full_name)], ['Course', x => esc(Store.offering(Store.byId('class_schedule', 'schedule_id', x.a.schedule_id).offering_id).course.title)], ['Status', x => badge(x.a.status)], ['Leave reason', x => x.a.leave_id ? esc(Store.byId('leave_request', 'leave_id', x.a.leave_id).reason) : 'No approved leave', 'text']], missed, 'Latest absences') : empty('No absences', 'Absences appear here after teachers take attendance.'));
  };

  /* ---- leave review (Function 4.0) ---- */
  P.leave = () => {
    const pending = Store.all('leave_request', l => l.status === 'Pending'), done = Store.all('leave_request', l => l.status !== 'Pending').sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at));
    const base = [['Student', l => `<strong>${esc(Store.user(l.student_id).full_name)}</strong><br><small>${esc(Store.classOf(Store.student(l.student_id).class_id).class_code)}</small>`], ['Leave date', l => date(l.leave_date)], ['Session', l => esc(l.leave_session)], ['Reason', l => esc(l.reason), 'text']];
    return head('Leave Requests', 'Approve or reject requests. The student is notified automatically.') + card(`Waiting for a decision (${pending.length})`, pending.length ? table([...base, ['', l => button('Review', `data-action="reviewLeave" data-id="${l.leave_id}"`)]], pending, 'Pending requests') : empty('All requests are reviewed', 'New requests appear here.')) +
      card('Decided', table([...base, ['Status', l => badge(l.status)], ['Reviewed by', l => esc(Store.user(l.reviewed_by).full_name)]], done, 'Decided requests'));
  };
  Actions.reviewLeave = el => { const l = Store.byId('leave_request', 'leave_id', el.dataset.id); UI.modal(`Leave request: ${Store.user(l.student_id).full_name}`, `<p><strong>${date(l.leave_date)}, ${esc(l.leave_session)}</strong></p><p>${esc(l.reason)}</p>` + form('review', hidden(l.leave_id) + field('Decision', 'status', { options: ['Approved', 'Rejected'] }) + field('Note to the student', 'note', { type: 'textarea', required: false, attrs: 'maxlength="300"', hint: 'Required when you reject a request.' }), 'Save decision')); };
  Forms.review = d => {
    if (d.status === 'Rejected' && !d.note.trim()) return 'Write a note that explains why you reject the request.';
    const l = Store.byId('leave_request', 'leave_id', d.id); Store.update(l, { status: d.status, reviewed_by: App.user.user_id, reviewed_at: Store.NOW, office_note: d.note.trim() || null });
    if (d.status === 'Approved') Store.excuseAbsences(l);
    Store.notify(l.student_id, `Your leave request for ${date(l.leave_date)} was ${d.status.toLowerCase()}.`, 'leave'); App.done(`Request ${d.status.toLowerCase()}`);
  };
})();
