/* Student pages: request courses, study lessons, hand in work, see results */
Pages.studentHome = () => {
  const u = Store.me(), courses = Store.coursesOf(u.user_id), waiting = Store.all('enrollments', e => e.student_id === u.user_id && e.status === 'pending');
  const todo = courses.flatMap(c => Store.assessmentsOf(c.course_id)).filter(a => !Store.submissionOf(u.user_id, a.assessment_id)).sort((a, b) => (a.due_date || '9').localeCompare(b.due_date || '9'));
  return h`${UI.head(`Hello, ${u.full_name}`, courses.length ? 'Continue where you stopped.' : 'Choose a course to begin.')}
    ${courses.length ? h`<section><h2>Your courses</h2>${courses.map(c => { const p = Store.progress(u.user_id, c.course_id); return h`<article class="course-row"><div class="course-top"><h3><a href="#/course/${c.course_id}">${c.title}</a></h3>${UI.meter(p.percent, 'Lessons completed')}</div>${p.total ? UI.path(Store.lessonsOf(c.course_id), u.user_id) : h`<p class="muted">The teacher has not added lessons yet.</p>`}</article>`; })}</section>`
      : UI.empty('You are not in a course yet.', UI.link('#/courses', 'See all courses', 'primary'))}
    ${waiting.length > 0 && h`<section><h2>Waiting for approval</h2><ul class="lines">${waiting.map(e => h`<li><a href="#/course/${e.course_id}">${Store.course(e.course_id).title}</a><span>Asked ${showDate(e.requested_at)}</span></li>`)}</ul></section>`}
    ${courses.length > 0 && h`<section><h2>Work to hand in</h2>${todo.length ? h`<ul class="lines">${todo.map(a => h`<li><a href="#/work/${a.assessment_id}">${a.title}</a><span>${TYPE[a.type]} for ${Store.course(a.course_id).title}</span><span>Due ${showDate(a.due_date)}</span></li>`)}</ul>` : h`<p class="muted">You have handed in everything.</p>`}</section>`}`;
};
Pages.courses = () => {
  const u = Store.me(), list = Store.all('courses');
  return h`${UI.head('Courses', u.role === 'student' ? 'Ask for a course. You can study it after an admin approves your request.' : 'Every course in the school.')}
    ${list.map(c => { const e = Store.request(u.user_id, c.course_id), n = Store.lessonsOf(c.course_id).length; return h`<article class="course-row side"><div><h3><a href="#/course/${c.course_id}">${c.title}</a></h3><p>${c.description}</p><p class="muted">${Store.user(c.teacher_id).full_name}, ${plural(n, 'lesson')}</p></div>
      <div>${u.role === 'student' ? requestState(c, e) : h`<p class="muted">${plural(Store.classList(c.course_id).length, 'student')}</p>`}</div></article>`; })}`;
};
const requestState = (c, e) => !e ? UI.button('request', c.course_id, 'Ask to join', 'primary', c.title) : e.status === 'approved' ? UI.link('#/course/' + c.course_id, 'Open course') : UI.state(e.status, REQUEST[e.status]);
Pages.studentCourse = c => {
  const u = Store.me(), e = Store.request(u.user_id, c.course_id), joined = Store.isIn(u.user_id, c.course_id), lessons = Store.lessonsOf(c.course_id), work = Store.assessmentsOf(c.course_id), p = Store.progress(u.user_id, c.course_id);
  return h`${UI.head(c.title, c.description, !joined && requestState(c, e), ['#/courses', 'courses'])}<p class="muted">Taught by ${Store.user(c.teacher_id).full_name}</p>
    <section><div class="course-top"><h2>Lessons</h2>${joined && UI.meter(p.percent, 'Lessons completed')}</div>${!lessons.length ? h`<p class="muted">The teacher has not added lessons yet.</p>` : joined ? UI.path(lessons, u.user_id) : h`<ol class="path locked">${lessons.map((l, i) => h`<li><i>${i + 1}</i><span>${l.title}<small>Opens after approval</small></span></li>`)}</ol>`}</section>
    ${joined && h`<section><h2>Quizzes and assignments</h2>${work.length ? workTable(work, u) : h`<p class="muted">There is no work for this course yet.</p>`}</section>`}`;
};
const workState = s => !s ? UI.state('todo', 'Not handed in') : s.status === 'published' ? UI.state('approved', 'Graded') : UI.state('pending', 'Waiting for grade');
const workTable = (work, u) => UI.table('Quizzes and assignments', ['Title', 'Type', 'Due', 'Status', 'Score'], work.map(a => { const s = Store.submissionOf(u.user_id, a.assessment_id);
  return [h`<a href="#/work/${a.assessment_id}">${a.title}</a>`, TYPE[a.type], showDate(a.due_date), workState(s), s && s.status === 'published' ? UI.mark(s.score, a.max_score) : h`<span class="muted">None yet</span>`]; }));
Pages.studentLesson = l => {
  const u = Store.me(), c = Store.course(l.course_id), list = Store.lessonsOf(c.course_id), i = list.indexOf(l), done = Store.isDone(u.user_id, l.lesson_id), files = Store.materialsOf(l.lesson_id), next = list[i + 1];
  if (!Store.isIn(u.user_id, c.course_id)) return Pages.blocked('This lesson opens after an admin approves your course request.', '#/course/' + c.course_id, c.title);
  return h`${UI.head(l.title, `Lesson ${i + 1} of ${list.length}`, '', ['#/course/' + c.course_id, c.title])}${UI.path(list, u.user_id)}
    <article class="reading">${l.content ? l.content.split(/\n+/).map(t => h`<p>${t}</p>`) : h`<p class="muted">The teacher has not written this lesson yet.</p>`}</article>
    <section><h2>Materials</h2>${files.length ? h`<ul class="lines">${files.map(m => h`<li>${UI.file(m)}</li>`)}</ul>` : h`<p class="muted">This lesson has no files.</p>`}</section>
    <div class="actions">${done ? UI.button('undone', l.lesson_id, 'Mark as not completed') : UI.button('done', l.lesson_id, 'Complete lesson', 'primary')}${next && UI.link('#/lesson/' + next.lesson_id, 'Next lesson: ' + next.title, done ? 'primary' : 'quiet')}</div>`;
};
Pages.studentWork = a => {
  const u = Store.me(), c = Store.course(a.course_id), s = Store.submissionOf(u.user_id, a.assessment_id);
  if (!Store.isIn(u.user_id, c.course_id)) return Pages.blocked('This work opens after an admin approves your course request.', '#/course/' + c.course_id, c.title);
  return h`${UI.head(a.title, `${TYPE[a.type]}, due ${showDate(a.due_date)}, maximum score ${a.max_score}`, '', ['#/course/' + c.course_id, c.title])}
    <div class="sheet"><section><h2>${a.type === 'quiz' ? 'Questions' : 'Instructions'}</h2>${questionList(a.questions)}</section>
    ${s ? h`<section><h2>Your answer</h2><div class="answer">${questionList(s.answer)}</div><p class="muted">Handed in ${showDate(s.submitted_at)}${Store.isLate(s) && ' (late)'}</p></section>
      ${s.status === 'published' ? h`<section class="graded"><h2>Your grade</h2>${UI.mark(s.score, a.max_score, true)}${s.feedback && h`<p class="pen">${s.feedback}</p>`}</section>` : h`<p class="note">Your teacher has your work. The grade shows here after the teacher publishes it.</p>`}`
      : UI.form('submit-work', a.assessment_id, UI.field('answer', 'Your answer', { rows: 7, note: a.type === 'quiz' ? 'Number your answers like the questions. You can hand in once.' : 'Write your answer or the name of your file. You can hand in once.' }), 'Hand in')}</div>`;
};
// "1. First? 2. Second?" is shown as one line for each question
const questionList = t => { const lines = String(t).split(/\n+|\s(?=\d+\.\s)/).filter(Boolean); return lines.map(x => h`<p>${x}</p>`); };
Pages.results = () => {
  const u = Store.me(), list = Store.coursesOf(u.user_id);
  return h`${UI.head('Progress and results', 'Results use published grades only.')}${list.length ? list.map(c => { const p = Store.progress(u.user_id, c.course_id), work = Store.assessmentsOf(c.course_id), r = Store.result(u.user_id, c.course_id);
    return h`<section><div class="course-top"><h2>${c.title}</h2>${UI.meter(p.percent, 'Lessons completed')}</div><p class="muted">${p.done} of ${plural(p.total, 'lesson')} completed. Result so far: ${percent(r).toLowerCase()}.</p>${work.length ? workTable(work, u) : ''}</section>`; }) : UI.empty('Your results show here after you join a course.', UI.link('#/courses', 'See all courses', 'primary'))}`;
};
Actions.request = id => { Store.requestCourse(id); return 'Request sent. An admin will check it.'; };
Actions.done = id => { Store.setDone(id, true); return 'Lesson completed'; };
Actions.undone = id => { Store.setDone(id, false); return 'Lesson marked as not completed'; };
Actions['sample-file'] = id => `${Store.material(id).file_name} is sample data, so there is no real file to open.`;
Forms['submit-work'] = (f, id) => { Store.submitWork(id, f.answer); return 'Work handed in'; };
