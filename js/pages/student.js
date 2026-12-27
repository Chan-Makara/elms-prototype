/* Student pages */
(() => {
  const { esc, icon, head, card, badge, button, linkButton, table, field, form, stat, meter, empty, date, dateTime, time, weekday, daysUntil, score } = UI;
  const P = Pages.Student;
  const active = u => Store.enrollments(u.user_id).filter(e => e.status === 'Enrolled');
  const term = c => `Year ${c.study_year} Semester ${c.study_term}`;
  const groupTerms = list => { const m = new Map(); list.forEach(e => { const k = term(e.offering.course); m.set(k, [...(m.get(k) || []), e]); }); return [...m]; };

  const examsOf = u => Store.enrollments(u.user_id).flatMap(e => Store.all('exam_result', r => r.enrollment_id === e.enrollment_id)
    .map(r => ({ ...Store.byId('exam', 'exam_id', r.exam_id), seat_no: r.seat_no, course: e.offering.course }))).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const upcoming = u => examsOf(u).filter(x => x.starts_at >= Store.NOW);

  const assignmentsOf = u => active(u).flatMap(e => Store.all('assignment', a => a.offering_id === e.offering_id).map(a => {
    const sub = Store.one('submission', s => s.assignment_id === a.assignment_id && s.enrollment_id === e.enrollment_id);
    return { ...a, enrollment: e, sub, state: sub ? 'Submitted' : a.due_at < Store.NOW ? 'Overdue' : 'Not submitted' };
  })).sort((a, b) => a.due_at.localeCompare(b.due_at));

  /* ---- dashboard ---- */
  P.dashboard = u => {
    const courses = active(u), exams = upcoming(u), todo = assignmentsOf(u).filter(a => !a.sub), done = Store.enrollments(u.user_id);
    const today = new Date(Store.TODAY + 'T12:00:00').getDay();
    const classes = Store.all('class_schedule', s => s.day_of_week === today && courses.some(c => c.offering_id === s.offering_id)).sort((a, b) => a.start_time.localeCompare(b.start_time));
    const retake = exams.find(x => x.exam_type === 'Re-exam');
    return head(`Hello, ${u.full_name}`, `${weekday(Store.TODAY)}, ${date(Store.TODAY)}. Class ${Store.classOf(Store.student(u.user_id).class_id).class_code}`) +
      (retake ? `<a class="alert" href="#/exams">${icon('clipboard')}<span><strong>You have a re-exam: ${esc(retake.course.title)}</strong>${dateTime(retake.starts_at)}, room ${esc(Store.room(retake.room_id).room_code)}</span></a>` : '') +
      `<div class="stats">${stat('Current courses', courses.length, 'this semester', '#/courses')}${stat('Assignments to submit', todo.length, todo[0] ? 'next due ' + date(todo[0].due_at) : 'nothing due', '#/courses')}${stat('Upcoming exams', exams.length, exams[0] ? 'next on ' + date(exams[0].starts_at) : 'none scheduled', '#/exams')}${stat('GPA so far', Store.gpa(done), 'from published results', '#/history')}</div>
      <div class="grid split">
        <div class="stack">
          ${card('Today’s classes', classes.length ? `<ul class="rows">${classes.map(s => { const o = Store.offering(s.offering_id); return `<li><b class="time">${time(s.start_time)}<br>${time(s.end_time)}</b><div><a href="#/course/${o.offering_id}">${esc(o.course.title)}</a><small>${esc(o.teacher.full_name)}, room ${esc(Store.room(s.room_id).room_code)}</small></div></li>`; }).join('')}</ul>` : empty('No classes today', 'Open Study Schedule to see the full week.'), linkButton('Full week', '#/schedule'))}
          ${card('Assignments to submit', todo.length ? `<ul class="rows">${todo.map(a => `<li><div><a href="#/course/${a.offering_id}/assignments">${esc(a.title)}</a><small>${esc(a.enrollment.offering.course.title)}</small></div><span class="end">${badge(a.state)}<small>Due ${date(a.due_at)}</small></span></li>`).join('')}</ul>` : empty('All assignments are submitted', 'New assignments appear here when a teacher publishes them.'))}
        </div>
        <div class="stack">
          ${card('Course progress', `<ul class="rows">${courses.map(e => { const p = Store.progress(e.enrollment_id, e.offering_id); return `<li><div class="grow"><a href="#/course/${e.offering_id}">${esc(e.offering.course.title)}</a>${meter(p.percent, 'Lesson progress')}<small>${p.done} of ${p.total} lessons done</small></div></li>`; }).join('')}</ul>`)}
          ${card('Latest announcements', `<ul class="rows">${Store.announcements(u).slice(0, 3).map(a => `<li><div><a href="#/announcements">${esc(a.title)}</a><small>${esc(a.category)}, ${date(a.published_at)}</small></div></li>`).join('')}</ul>`, linkButton('See all', '#/announcements'))}
        </div>
      </div>`;
  };

  /* ---- course catalog ---- */
  const search = { text: '', program: '', year: '' };
  P.catalog = () => {
    const list = Store.all('course', c => (!search.program || c.program_id === Number(search.program)) && (!search.year || c.study_year === Number(search.year)) && (c.title + ' ' + c.course_code).toLowerCase().includes(search.text.toLowerCase()));
    return head('Course Catalog', 'All courses offered by the school. The Academic Office enrolls you in your courses.') +
      `<form class="filters" data-live="catalog" role="search">${field('Search', 'text', { type: 'search', value: search.text, required: false, attrs: 'placeholder="Course name or code"' })}${field('Program', 'program', { value: search.program, required: false, options: [['', 'All programs'], ...Store.all('program').map(p => [p.program_id, p.program_name])] })}${field('Year', 'year', { value: search.year, required: false, options: [['', 'All years'], [1, 'Year 1'], [2, 'Year 2'], [3, 'Year 3'], [4, 'Year 4']] })}</form>
      <p class="muted" role="status">${list.length} ${list.length === 1 ? 'course' : 'courses'}</p>` +
      (list.length ? `<div class="tiles">${list.map(c => `<article class="card tile"><small>${esc(c.course_code)}</small><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p><footer><span>${term(c)}</span><span>${c.credits} credits</span></footer></article>`).join('')}</div>` : empty('No course matches your search', 'Try a shorter word or choose all programs.'));
  };
  Forms.liveCatalog = d => Object.assign(search, d);

  /* ---- my courses ---- */
  P.courses = u => {
    const past = groupTerms(Store.enrollments(u.user_id).filter(e => e.status === 'Completed')).reverse();
    return head('My Courses', 'Your current courses first, then every past semester.') + `<h2 class="section">This semester</h2><div class="tiles">${active(u).map(e => { const p = Store.progress(e.enrollment_id, e.offering_id), c = e.offering.course; return `<a class="card tile" href="#/course/${e.offering_id}"><small>${esc(c.course_code)}</small><h3>${esc(c.title)}</h3><p>${esc(e.offering.teacher.full_name)}</p>${meter(p.percent, 'Lesson progress')}<footer><span>${p.done} of ${p.total} lessons</span><span>${c.credits} credits</span></footer></a>`; }).join('')}</div>` +
      past.map(([name, list], i) => `<details class="card fold" ${i === 0 ? 'open' : ''}><summary>${name}<span>${list.length} courses</span></summary><ul class="rows">${list.map(e => `<li><div><a href="#/course/${e.offering_id}">${esc(e.offering.course.title)}</a><small>${esc(e.offering.teacher.full_name)}</small></div><span class="end">${badge('Completed')}</span></li>`).join('')}</ul></details>`).join('');
  };

  /* ---- course details ---- */
  const TABS = [['lessons', 'Lessons'], ['assignments', 'Assignments'], ['grades', 'Grades'], ['schedule', 'Schedule'], ['participants', 'Participants'], ['competencies', 'Competencies']];
  P.course = (u, [id, tab = 'lessons']) => {
    const e = Store.enrollments(u.user_id).find(x => x.offering_id === Number(id));
    if (!e) return head('Course not available') + empty('You are not enrolled in this course', 'Open My Courses to see your courses, or contact the Academic Office.');
    const o = e.offering;
    const views = {
      lessons: () => {
        const list = Store.all('lesson', l => l.offering_id === o.offering_id && l.published_on <= Store.TODAY);
        return list.length ? list.map(l => {
          const done = Store.one('lesson_progress', p => p.enrollment_id === e.enrollment_id && p.lesson_id === l.lesson_id);
          return `<article class="lesson ${done ? 'done' : ''}"><div><small>Lesson ${l.lesson_no}, ${date(l.published_on)}</small><h3>${esc(l.title)}</h3><div class="materials">${UI.materials(l.lesson_id)}</div></div><button type="button" class="btn ${done ? 'done' : 'quiet'}" aria-pressed="${!!done}" data-action="toggleLesson" data-enrollment="${e.enrollment_id}" data-lesson="${l.lesson_id}">${done ? icon('check') + 'Done' : 'Mark as done'}</button></article>`;
        }).join('') : empty('No lessons online', 'The teacher has not published lessons for this course.');
      },
      assignments: () => {
        const list = assignmentsOf(u).filter(a => a.offering_id === o.offering_id);
        return list.length ? list.map(a => `<article class="lesson"><div><small>Due ${dateTime(a.due_at)}, ${score(a.max_score)} points</small><h3>${esc(a.title)}</h3><p>${esc(a.instructions)}</p>${a.sub ? `<p class="muted">Submitted ${esc(a.sub.file_name)} on ${dateTime(a.sub.submitted_at)}</p>` : ''}${a.sub && a.sub.score != null ? `<p><strong>Score: ${score(a.sub.score)} / ${score(a.max_score)}</strong><br>${esc(a.sub.feedback)}</p>` : ''}</div><div class="end">${badge(a.state)}${!a.sub && a.state !== 'Overdue' ? button('Submit work', `data-action="submitWork" data-id="${a.assignment_id}" data-enrollment="${e.enrollment_id}"`) : ''}</div></article>`).join('') : empty('No assignments', 'Assignments appear here when the teacher publishes them.');
      },
      grades: () => { const g = e.grade; return g.midterm == null && g.final == null ? empty('No results yet', 'Results appear here after the Academic Office publishes them.') : `<dl class="facts wide">${[['Midterm (40%)', score(g.midterm)], ['Final (60%)', score(g.final)], ['Re-exam', score(g.re_exam)], ['Total', score(g.total)], ['Grade', g.letter || '–']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`; },
      schedule: () => UI.offeringSchedule(o.offering_id),
      participants: () => UI.participants(o),
      competencies: () => UI.competencies(o.course_id)
    };
    if (!views[tab]) tab = 'lessons';
    return UI.courseHead(o) + UI.tabs(TABS, `#/course/${o.offering_id}`, tab) + `<section class="card">${views[tab]()}</section>`;
  };
  UI.courseHead = o => `<div class="course-head"><small>${esc(o.course.course_code)}, ${term(o.course)}, class ${esc(o.class_group.class_code)}</small><h1 tabindex="-1">${esc(o.course.title)}</h1><p>${esc(o.course.description)}</p><footer><span>${icon('user')}${esc(o.teacher.full_name)}</span><span>${icon('award')}${o.course.credits} credits</span>${o.telegram_url ? `<a href="${esc(o.telegram_url)}" target="_blank" rel="noopener">${icon('link')}Telegram group</a>` : ''}</footer></div>`;
  UI.tabs = (tabs, base, current) => `<nav class="tabs" aria-label="Course sections">${tabs.map(([k, l]) => `<a href="${base}/${k}" ${k === current ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
  UI.materials = lessonId => Store.all('learning_material', m => m.lesson_id === lessonId).map(m => m.material_type === 'Link' ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${icon('link')}${esc(m.title)}</a>` : `<button type="button" data-action="openMaterial" data-id="${m.material_id}">${icon(m.material_type.toLowerCase())}${esc(m.title)}</button>`).join('');
  UI.offeringSchedule = id => { const s = Store.all('class_schedule', x => x.offering_id === id); return s.length ? table([['Day', r => UI.DAYS[r.day_of_week]], ['Time', r => `${time(r.start_time)}–${time(r.end_time)}`], ['Room', r => `${esc(Store.room(r.room_id).room_code)}, ${esc(Store.room(r.room_id).building)}`]], s, 'Class times') : empty('No classes scheduled', 'This course has no class times in the current timetable.'); };
  UI.participants = o => table([['Name', r => esc(r.full_name)], ['Role', r => esc(r.role)]], [o.teacher, ...Store.all('enrollment', x => x.offering_id === o.offering_id).map(x => Store.user(x.student_id))], 'Participants');
  UI.competencies = courseId => { const c = Store.all('course_competency', x => x.course_id === courseId); return c.length ? `<ul class="ticks">${c.map(x => `<li>${icon('check')}${esc(x.description)}</li>`).join('')}</ul>` : empty('No competencies listed', 'The skills for this course have not been added.'); };

  Actions.openMaterial = el => { const m = Store.byId('learning_material', 'material_id', el.dataset.id); UI.modal(m.title, `<p>${m.material_type === 'Video' ? 'The video player' : 'The document'} opens here in the finished system.</p><p class="muted">This prototype stores the material record (${esc(m.url)}) but does not include the real file.</p>`); };
  Actions.toggleLesson = el => {
    const key = { enrollment_id: Number(el.dataset.enrollment), lesson_id: Number(el.dataset.lesson) };
    const row = Store.one('lesson_progress', p => p.enrollment_id === key.enrollment_id && p.lesson_id === key.lesson_id);
    row ? Store.remove('lesson_progress', row) : Store.insert('lesson_progress', { ...key, completed_at: Store.NOW });
    App.render(); UI.toast(row ? 'Lesson marked as not done' : 'Lesson marked as done');
  };
  Actions.submitWork = el => UI.modal('Submit work', form('submission', `<input type="hidden" name="assignment_id" value="${el.dataset.id}"><input type="hidden" name="enrollment_id" value="${el.dataset.enrollment}">` + field('Choose your file', 'file', { type: 'file', attrs: 'accept=".pdf,.zip,.docx,.sh,.py"', hint: 'PDF, ZIP, DOCX, SH or PY. The prototype saves the file name only.' }), 'Submit work'));
  Forms.submission = d => {
    if (!d.file || !d.file.name) return 'Choose a file before you submit.';
    Store.insert('submission', { assignment_id: Number(d.assignment_id), enrollment_id: Number(d.enrollment_id), file_name: d.file.name, submitted_at: Store.NOW, score: null, feedback: null }, 'submission_id');
    App.done('Work submitted');
  };

  /* ---- schedule and exams ---- */
  P.schedule = u => head('Study Schedule', 'Year 3 Semester 2, from 7 December 2026.') + UI.timetable(active(u).map(e => e.offering_id));

  const examColumns = [['Course', x => `<strong>${esc(x.course.title)}</strong>`], ['Type', x => badge(x.exam_type)], ['Date', x => `${weekday(x.starts_at)}, ${date(x.starts_at)}`], ['Time', x => `${time(x.starts_at)} (${x.duration_minutes} min)`], ['Room', x => `${esc(Store.room(x.room_id).room_code)}, ${esc(Store.room(x.room_id).building)}`], ['Seat', x => x.seat_no, 'num'], ['In', x => `${daysUntil(x.starts_at)} days`, 'num']];
  P.exams = u => {
    const list = upcoming(u), re = list.filter(x => x.exam_type === 'Re-exam'), normal = list.filter(x => x.exam_type !== 'Re-exam');
    return head('Exam Schedule', 'Your own exams, with room and seat number.') +
      (re.length ? card('Re-examinations', table(examColumns, re, 'Re-examinations')) : '') +
      card('Upcoming exams', normal.length ? table(examColumns, normal, 'Upcoming exams') : empty('No exams scheduled', 'Exams appear here when the Academic Office schedules them.'));
  };

  /* ---- results and academic history (Function 3.0) ---- */
  const gradeBadge = g => g.letter ? badge(g.letter, g.letter === 'F' ? 'bad' : g.letter[0] === 'A' ? 'good' : 'info') : '–';
  const resultColumns = [['Course', e => `<strong>${esc(e.offering.course.title)}</strong>`], ['Credits', e => e.offering.course.credits, 'num'], ['Midterm', e => score(e.grade.midterm), 'num'], ['Final', e => score(e.grade.final), 'num'], ['Re-exam', e => score(e.grade.re_exam), 'num'], ['Total', e => score(e.grade.total), 'num'], ['Grade', e => gradeBadge(e.grade)]];
  let chosen = '';
  P.results = u => {
    const groups = groupTerms(Store.enrollments(u.user_id).filter(e => e.grade.midterm != null || e.grade.final != null)).reverse();
    if (!groups.length) return head('Exam Results') + empty('No published results', 'Results appear here after the Academic Office publishes them.');
    const [name, list] = groups.find(g => g[0] === chosen) || groups[0], failed = list.filter(e => e.grade.letter === 'F');
    return head('Exam Results', 'Total = 40% midterm + 60% final. A re-exam score replaces the final score. The pass mark is 50.') +
      `<form class="filters" data-live="results">${field('Semester', 'term', { value: name, options: groups.map(g => g[0]) })}</form>` +
      (failed.length ? `<a class="alert" href="#/exams">${icon('clipboard')}<span><strong>Re-exam required: ${failed.map(e => esc(e.offering.course.title)).join(', ')}</strong>Open Exam Schedule for the date and room.</span></a>` : '') +
      card(`${name}, GPA ${Store.gpa(list)}`, table(resultColumns, list, 'Exam results'));
  };
  Forms.liveResults = d => { chosen = d.term; };

  P.history = u => {
    const list = Store.enrollments(u.user_id), groups = groupTerms(list), credits = list.filter(e => e.grade.letter && e.grade.letter !== 'F').reduce((s, e) => s + e.offering.course.credits, 0);
    return head('Academic History', 'Every semester from Year 1 to now.', button('Print', 'data-action="print"', 'quiet')) + `<dl class="facts wide card"><div><dt>GPA</dt><dd>${Store.gpa(list)}</dd></div><div><dt>Credits earned</dt><dd>${credits}</dd></div><div><dt>Courses taken</dt><dd>${list.length}</dd></div><div><dt>Semesters</dt><dd>${groups.length}</dd></div></dl>` +
      groups.map(([name, l]) => card(`${name}`, table(resultColumns, l, name), `<span class="muted">GPA ${Store.gpa(l)}</span>`)).join('');
  };
  Actions.print = () => window.print();

  /* ---- certificates ---- */
  const HELP = { Ready: 'Your certificate is ready. Collect it from the Academic Office with your student ID card.', Collected: 'You have collected this certificate.', 'Not Eligible': 'You can collect it after you pass every required course.' };
  P.certificates = u => head('Certificates', 'Check whether a certificate is ready and see how it looks.') + `<div class="tiles wide-tiles">${Store.all('certificate', c => c.student_id === u.user_id).map(c => `<article class="card tile">${badge(c.status)}<h3>${esc(c.certificate_type)} Certificate</h3><p>${HELP[c.status]}</p><footer><span>${c.certificate_no ? 'No. ' + esc(c.certificate_no) : ''}</span><span>${c.issued_on ? date(c.issued_on) : ''}</span></footer>${c.status !== 'Not Eligible' ? button('Preview template', `data-action="previewCertificate" data-id="${c.certificate_id}"`, 'quiet') : ''}</article>`).join('') || empty('No certificates', 'Certificates appear here when the Academic Office adds them.')}</div>`;
  Actions.previewCertificate = el => {
    const c = Store.byId('certificate', 'certificate_id', el.dataset.id), s = Store.student(c.student_id), g = Store.classOf(s.class_id);
    UI.modal('Certificate preview', `<div class="certificate"><small>Sample template, not an official document</small><h3>Certificate of ${esc(c.certificate_type)}</h3><p>This is to certify that</p><strong>${esc(Store.user(c.student_id).full_name)}</strong><p>has completed the ${esc(c.certificate_type.toLowerCase())} course in ${esc(Store.byId('program', 'program_id', g.program_id).program_name)}.</p><footer><span>No. ${esc(c.certificate_no)}</span><span>${date(c.issued_on)}</span></footer></div>`);
  };

  /* ---- attendance (Function 4.0) ---- */
  P.attendance = u => {
    const courses = active(u), t = Store.attendance(courses.map(e => e.enrollment_id)), missed = t.rows.filter(a => a.status !== 'Present').sort((a, b) => b.session_date.localeCompare(a.session_date));
    return head('Attendance', 'Recorded by your teachers in every class. Excused classes do not lower your rate.', linkButton('Request leave', '#/leave')) +
      `<div class="stats">${stat('Attendance rate', t.rate == null ? '–' : t.rate + '%', 'this semester', '#/attendance')}${stat('Absent', t.absent, 'without approved leave', '#/attendance')}${stat('Late', t.late, 'counted as attended', '#/attendance')}${stat('Excused', t.excused, 'with approved leave', '#/leave')}</div>` +
      card('By course', table([['Course', e => `<strong>${esc(e.offering.course.title)}</strong>`], ['Classes', e => Store.attendance([e.enrollment_id]).sessions, 'num'], ['Present', e => Store.attendance([e.enrollment_id]).present, 'num'], ['Late', e => Store.attendance([e.enrollment_id]).late, 'num'], ['Absent', e => Store.attendance([e.enrollment_id]).absent, 'num'], ['Excused', e => Store.attendance([e.enrollment_id]).excused, 'num'], ['Rate', e => UI.rate(Store.attendance([e.enrollment_id]).rate)]], courses, 'Attendance by course')) +
      card('Late, absent and excused', missed.length ? table([['Date', a => `${weekday(a.session_date).slice(0, 3)}, ${date(a.session_date)}`], ['Time', a => time(Store.byId('class_schedule', 'schedule_id', a.schedule_id).start_time)], ['Course', a => esc(courses.find(e => e.enrollment_id === a.enrollment_id).offering.course.title)], ['Status', a => badge(a.status)], ['Reason', a => a.leave_id ? esc(Store.byId('leave_request', 'leave_id', a.leave_id).reason) : '–', 'text']], missed, 'Classes not fully attended') : empty('You attended every class', 'Late, absent and excused classes appear here.'));
  };

  /* ---- leave request (Function 4.0) ---- */
  const SESSIONS = ['Full day', 'Session 1', 'Session 2', 'Session 3', 'Sessions 1 and 2', 'Sessions 2 and 3', 'Sessions 1 and 3'];
  P.leave = u => {
    const list = Store.all('leave_request', l => l.student_id === u.user_id).sort((a, b) => b.leave_date.localeCompare(a.leave_date)), n = s => list.filter(l => l.status === s).length;
    return head('Leave Request', 'Send a request before the end of Session 1 and follow its status here.', button('New leave request', 'data-action="newLeave"', 'primary', 'plus')) +
      `<dl class="facts wide card">${['Pending', 'Approved', 'Rejected'].map(s => `<div><dt>${s}</dt><dd>${n(s)}</dd></div>`).join('')}</dl>` +
      card('My requests', list.length ? table([['Leave date', l => date(l.leave_date)], ['Session', l => esc(l.leave_session)], ['Reason', l => esc(l.reason), 'text'], ['Status', l => badge(l.status)], ['Office note', l => esc(l.office_note || '–'), 'text'], ['', l => l.status === 'Pending' ? button('Withdraw', `data-action="withdrawLeave" data-id="${l.leave_id}"`, 'quiet') : '']], list, 'Leave requests') : empty('No leave requests', 'Choose New leave request to send your first one.'));
  };
  Actions.newLeave = () => UI.modal('New leave request', form('leave', field('Leave date', 'leave_date', { type: 'date', attrs: `min="${Store.TODAY}"` }) + field('Session', 'leave_session', { options: SESSIONS }) + field('Reason', 'reason', { type: 'textarea', attrs: 'minlength="10" maxlength="500"', hint: 'Be specific. Requests with unclear reasons are rejected.' }), 'Send request'));
  Forms.leave = d => {
    const id = App.user.user_id;
    if (d.leave_date < Store.TODAY) return 'Choose today or a later date.';
    if (d.reason.trim().length < 10) return 'Write a clear reason with at least 10 characters.';
    if (Store.one('leave_request', l => l.student_id === id && l.leave_date === d.leave_date && l.leave_session === d.leave_session)) return 'You already sent a request for this date and session.';
    Store.insert('leave_request', { student_id: id, leave_date: d.leave_date, leave_session: d.leave_session, reason: d.reason.trim(), status: 'Pending', submitted_at: Store.NOW, reviewed_by: null, reviewed_at: null, office_note: null }, 'leave_id');
    App.done('Leave request sent');
  };
  Actions.withdrawLeave = el => { const l = Store.byId('leave_request', 'leave_id', el.dataset.id); if (l && l.status === 'Pending') Store.remove('leave_request', l); App.render(); UI.toast('Leave request withdrawn'); };
})();
