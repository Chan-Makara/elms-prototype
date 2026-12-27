/* Teacher pages */
(() => {
  const { esc, head, card, badge, button, linkButton, table, field, form, stat, empty, date, dateTime, weekday, time, score } = UI;
  const P = Pages.Teacher;
  const mine = u => Store.all('course_offering', o => o.teacher_id === u.user_id).map(o => Store.offering(o.offering_id));
  const current = u => mine(u).filter(o => o.semester.end_date >= Store.TODAY);
  const toMark = o => Store.all('submission', s => s.score == null && Store.byId('assignment', 'assignment_id', s.assignment_id).offering_id === o.offering_id);
  const studentOf = enrollmentId => Store.user(Store.byId('enrollment', 'enrollment_id', enrollmentId).student_id);

  P.dashboard = u => {
    const list = current(u), marks = list.flatMap(toMark), ids = list.map(o => o.offering_id), exams = Store.all('exam', x => ids.includes(x.offering_id) && x.starts_at >= Store.NOW);
    return head(`Hello, ${u.full_name}`, `${weekday(Store.TODAY)}, ${date(Store.TODAY)}`) +
      `<div class="stats">${stat('Current courses', list.length, 'this semester', '#/courses')}${stat('Submissions to mark', marks.length, 'waiting for a score', '#/courses')}${stat('Upcoming exams', exams.length, 'in your courses', '#/scores')}</div>
      <div class="grid split">${card('Submissions to mark', marks.length ? `<ul class="rows">${marks.map(s => { const a = Store.byId('assignment', 'assignment_id', s.assignment_id); return `<li><div><a href="#/course/${a.offering_id}/submissions">${esc(studentOf(s.enrollment_id).full_name)}</a><small>${esc(a.title)}</small></div><small class="end">${date(s.submitted_at)}</small></li>`; }).join('')}</ul>` : empty('Nothing to mark', 'New student submissions appear here.'))}
      ${card('Latest announcements', `<ul class="rows">${Store.announcements(u).slice(0, 4).map(a => `<li><div><a href="#/announcements">${esc(a.title)}</a><small>${esc(a.category)}, ${date(a.published_at)}</small></div></li>`).join('')}</ul>`)}</div>`;
  };

  P.courses = u => head('My Courses', 'Courses assigned to you by the Academic Office.') + `<div class="tiles">${current(u).map(o => `<a class="card tile" href="#/course/${o.offering_id}"><small>${esc(o.course.course_code)}, class ${esc(o.class_group.class_code)}</small><h3>${esc(o.course.title)}</h3><p>${Store.all('enrollment', e => e.offering_id === o.offering_id).length} students</p><footer><span>${Store.all('lesson', l => l.offering_id === o.offering_id).length} lessons</span><span>${toMark(o).length} to mark</span></footer></a>`).join('')}</div>`;

  P.schedule = u => head('Teaching Schedule', 'Your classes this semester.') + UI.timetable(current(u).map(o => o.offering_id));

  const TABS = [['lessons', 'Lessons'], ['assignments', 'Assignments'], ['submissions', 'Submissions'], ['schedule', 'Schedule'], ['participants', 'Participants'], ['competencies', 'Competencies']];
  P.course = (u, [id, tab = 'lessons']) => {
    const o = mine(u).find(x => x.offering_id === Number(id));
    if (!o) return head('Course not available') + empty('This course is not assigned to you', 'Open My Courses to see your courses.');
    const assignments = Store.all('assignment', a => a.offering_id === o.offering_id);
    const views = {
      lessons: () => `<div class="card-head"><h2>Lessons</h2>${button('Add lesson', `data-action="newLesson" data-id="${o.offering_id}"`, 'primary', 'plus')}</div>` + (Store.all('lesson', l => l.offering_id === o.offering_id).map(l => `<article class="lesson"><div><small>Lesson ${l.lesson_no}, ${date(l.published_on)}</small><h3>${esc(l.title)}</h3><div class="materials">${UI.materials(l.lesson_id)}</div></div></article>`).join('') || empty('No lessons yet', 'Add the first lesson for this class.')),
      assignments: () => `<div class="card-head"><h2>Assignments</h2>${button('Add assignment', `data-action="newAssignment" data-id="${o.offering_id}"`, 'primary', 'plus')}</div>` + (assignments.map(a => `<article class="lesson"><div><small>Due ${dateTime(a.due_at)}, ${score(a.max_score)} points</small><h3>${esc(a.title)}</h3><p>${esc(a.instructions)}</p></div><small class="end">${Store.all('submission', s => s.assignment_id === a.assignment_id).length} submitted</small></article>`).join('') || empty('No assignments yet', 'Add an assignment for this class.')),
      submissions: () => { const subs = Store.all('submission', s => assignments.some(a => a.assignment_id === s.assignment_id)); return subs.length ? table([['Student', s => `<strong>${esc(studentOf(s.enrollment_id).full_name)}</strong>`], ['Assignment', s => esc(Store.byId('assignment', 'assignment_id', s.assignment_id).title)], ['File', s => esc(s.file_name)], ['Submitted', s => dateTime(s.submitted_at)], ['Score', s => s.score == null ? badge('Not marked', 'warn') : `${score(s.score)} / ${score(Store.byId('assignment', 'assignment_id', s.assignment_id).max_score)}`], ['', s => button(s.score == null ? 'Mark' : 'Edit mark', `data-action="mark" data-id="${s.submission_id}"`, 'quiet')]], subs, 'Submissions') : empty('No submissions yet', 'Student work appears here.'); },
      schedule: () => UI.offeringSchedule(o.offering_id), participants: () => UI.participants(o), competencies: () => UI.competencies(o.course_id)
    };
    if (!views[tab]) tab = 'lessons';
    return UI.courseHead(o) + UI.tabs(TABS, `#/course/${o.offering_id}`, tab) + `<section class="card">${views[tab]()}</section>`;
  };

  const notifyClass = (offeringId, message) => Store.all('enrollment', e => e.offering_id === offeringId).forEach(e => Store.notify(e.student_id, message, 'courses'));
  const hidden = id => `<input type="hidden" name="id" value="${id}">`;
  Actions.newLesson = el => UI.modal('Add lesson', form('lesson', hidden(el.dataset.id) + field('Lesson title', 'title', { attrs: 'maxlength="150"' }) + field('Material type', 'type', { options: ['File', 'Video', 'Link'] }) + field('Material title', 'material') + field('File path or link', 'url', { hint: 'For a link, start with https://' }), 'Publish lesson'));
  Forms.lesson = d => {
    if (d.type === 'Link' && !/^https?:\/\//i.test(d.url)) return 'A link must start with https:// or http://.';
    const id = Number(d.id), no = Math.max(0, ...Store.all('lesson', l => l.offering_id === id).map(l => l.lesson_no)) + 1;
    const l = Store.insert('lesson', { offering_id: id, lesson_no: no, title: d.title.trim(), published_on: Store.TODAY }, 'lesson_id');
    Store.insert('learning_material', { lesson_id: l.lesson_id, material_type: d.type, title: d.material.trim(), url: d.url.trim() }, 'material_id');
    notifyClass(id, `New lesson in ${Store.offering(id).course.title}: ${l.title}.`); App.done('Lesson published');
  };
  Actions.newAssignment = el => UI.modal('Add assignment', form('assignment', hidden(el.dataset.id) + field('Title', 'title', { attrs: 'maxlength="150"' }) + field('Instructions', 'instructions', { type: 'textarea' }) + field('Due date', 'due', { type: 'date', attrs: `min="${Store.TODAY}"` }) + field('Points', 'max', { type: 'number', value: 100, attrs: 'min="1" max="100"' }), 'Publish assignment'));
  Forms.assignment = d => {
    const id = Number(d.id);
    Store.insert('assignment', { offering_id: id, title: d.title.trim(), instructions: d.instructions.trim(), due_at: d.due + ' 23:59:00', max_score: Number(d.max) }, 'assignment_id');
    notifyClass(id, `New assignment in ${Store.offering(id).course.title}: ${d.title.trim()}.`); App.done('Assignment published');
  };
  Actions.mark = el => { const s = Store.byId('submission', 'submission_id', el.dataset.id), a = Store.byId('assignment', 'assignment_id', s.assignment_id); UI.modal(`Mark ${studentOf(s.enrollment_id).full_name}`, `<p class="muted">${esc(a.title)}, ${esc(s.file_name)}</p>` + form('mark', hidden(s.submission_id) + field(`Score out of ${score(a.max_score)}`, 'score', { type: 'number', value: s.score, attrs: `min="0" max="${a.max_score}" step="0.5"` }) + field('Feedback', 'feedback', { type: 'textarea', value: s.feedback, required: false }), 'Save mark')); };
  Forms.mark = d => { const s = Store.byId('submission', 'submission_id', d.id); Store.update(s, { score: Number(d.score), feedback: d.feedback.trim() || null }); Store.notify(studentOf(s.enrollment_id).user_id, `Your work was marked: ${Store.byId('assignment', 'assignment_id', s.assignment_id).title}.`, 'courses'); App.done('Mark saved'); };

  /* ---- attendance (Function 4.0) ---- */
  const className = c => `Session ${Store.sessionNo(c.s)}, ${time(c.s.start_time)}–${time(c.s.end_time)}`;
  const recordsOf = c => Store.all('attendance', a => a.schedule_id === c.s.schedule_id && a.session_date === c.day);
  const classStudents = o => Store.all('enrollment', e => e.offering_id === o.offering_id && e.status === 'Enrolled');
  P.attendance = (u, [scheduleId, day]) => {
    const list = current(u).flatMap(Store.classDates).sort((a, b) => b.day.localeCompare(a.day) || a.s.start_time.localeCompare(b.s.start_time));
    const c = list.find(x => x.s.schedule_id === Number(scheduleId) && x.day === day);
    if (c) {
      const records = recordsOf(c), old = e => records.find(a => a.enrollment_id === e.enrollment_id), leave = e => Store.approvedLeave(e.student_id, c.day, c.s);
      return head(`Attendance: ${c.o.course.title}`, `${weekday(c.day)}, ${date(c.day)}. ${className(c)}, class ${c.o.class_group.class_code}`, linkButton('Back to classes', '#/attendance')) +
        card('', form('attendance', `<input type="hidden" name="schedule" value="${c.s.schedule_id}"><input type="hidden" name="day" value="${c.day}">` + table([['Student ID', e => esc(Store.user(e.student_id).login_id)], ['Student', e => `<strong>${esc(Store.user(e.student_id).full_name)}</strong>`], ['Approved leave', e => leave(e) ? badge(leave(e).leave_session, 'info') : '–'],
          ['Status', e => { const now = old(e) ? old(e).status : leave(e) ? 'Excused' : 'Present'; return `<select name="e${e.enrollment_id}" aria-label="Status for ${esc(Store.user(e.student_id).full_name)}">${['Present', 'Late', leave(e) ? 'Excused' : 'Absent'].map(s => `<option ${s === now ? 'selected' : ''}>${s}</option>`).join('')}</select>`; }]], classStudents(c.o), 'Class attendance'), 'Save attendance') + '<p class="muted">Students with approved leave are excused automatically. Choose Present if the student came to class.</p>');
    }
    const n = (x, s) => recordsOf(x).filter(a => a.status === s).length;
    return head('Attendance', 'Open a class to mark each student Present, Late or Absent.') + card('Classes this semester', list.length ? table([['Date', x => `<strong>${weekday(x.day).slice(0, 3)}, ${date(x.day)}</strong>${x.day === Store.TODAY ? ' ' + badge('Today', 'info') : ''}`], ['Time', x => className(x)], ['Course', x => `${esc(x.o.course.title)} (${esc(x.o.class_group.class_code)})`], ['Attended', x => recordsOf(x).length ? `${n(x, 'Present') + n(x, 'Late')} / ${recordsOf(x).length}` : badge('Not taken')], ['Absent', x => recordsOf(x).length ? n(x, 'Absent') : '–', 'num'], ['Excused', x => recordsOf(x).length ? n(x, 'Excused') : '–', 'num'],
      ['', x => linkButton(recordsOf(x).length ? 'Edit' : 'Take attendance', `#/attendance/${x.s.schedule_id}/${x.day}`, recordsOf(x).length ? 'quiet' : 'primary')]], list, 'Classes') : empty('No classes yet', 'Classes appear here when the Academic Office adds class times.'));
  };
  Forms.attendance = d => {
    const s = Store.byId('class_schedule', 'schedule_id', d.schedule);
    classStudents({ offering_id: s.offering_id }).forEach(e => Store.saveAttendance(e.enrollment_id, s, d.day, d['e' + e.enrollment_id], App.user.user_id));
    location.hash = '#/attendance'; App.done('Attendance saved');
  };

  /* ---- exam timetable and scores (Function 3.0) ---- */
  P.scores = (u, [examId]) => {
    const ids = mine(u).map(o => o.offering_id), exams = Store.all('exam', x => ids.includes(x.offering_id) && !x.results_published).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const x = exams.find(e => e.exam_id === Number(examId));
    if (x) {
      const o = Store.offering(x.offering_id), rows = Store.all('exam_result', r => r.exam_id === x.exam_id);
      return head(`${x.exam_type} scores`, `${o.course.title}, ${dateTime(x.starts_at)}`, linkButton('Back to exams', '#/scores')) + card('', form('scores', hidden(x.exam_id) + table([['Seat', r => r.seat_no], ['Student', r => esc(studentOf(r.enrollment_id).full_name)], ['Score (0–100)', r => `<input type="number" min="0" max="100" step="0.5" name="s${r.enrollment_id}" value="${r.score ?? ''}" aria-label="Score for ${esc(studentOf(r.enrollment_id).full_name)}">`]], rows, 'Exam scores'), 'Save scores') + '<p class="muted">Students see the scores after the Academic Office publishes them.</p>');
    }
    return head('Exam Scores', 'Your exam timetable. Open an exam to enter scores.') + card('Exams', exams.length ? table([['Course', e => `<strong>${esc(Store.offering(e.offering_id).course.title)}</strong>`], ['Type', e => badge(e.exam_type)], ['Date', e => dateTime(e.starts_at)], ['Room', e => esc(Store.room(e.room_id).room_code)], ['Marked', e => { const r = Store.all('exam_result', q => q.exam_id === e.exam_id); return `${r.filter(q => q.score != null).length} / ${r.length}`; }, 'num'], ['', e => linkButton('Enter scores', `#/scores/${e.exam_id}`)]], exams, 'Exams') : empty('No open exams', 'Exams appear here when the Academic Office schedules them.'));
  };
  Forms.scores = d => { Store.all('exam_result', r => r.exam_id === Number(d.id)).forEach(r => { const v = d['s' + r.enrollment_id]; Store.update(r, { score: v === '' ? null : Number(v) }); }); App.done('Scores saved'); };
})();
