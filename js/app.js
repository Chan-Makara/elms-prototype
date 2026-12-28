/* Menu, page addresses and events */
const LOGO = h`<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 24V9M16 24V9M27 24V9" /><circle cx="5" cy="9" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="27" cy="9" r="4"/><path d="M5 24h22"/></svg>`;
const MENU = {
  student: [['home', 'Home'], ['courses', 'Courses'], ['results', 'Results']],
  teacher: [['home', 'Your courses'], ['grading', 'Grading'], ['report', 'Class report']],
  admin: [['home', 'Requests'], ['users', 'Users'], ['courses', 'Courses'], ['report', 'School report']]
};
const go = to => { if (location.hash === to) render(); else location.hash = to; };
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`; };
Pages.blocked = (text, href, label) => h`${UI.head('You cannot open this page')}${UI.empty(text, UI.link(href || '#/home', 'Go to ' + (label || 'home'), 'primary'))}`;

function page(name, id, u) {
  const is = r => u.role === r, home = { student: Pages.studentHome, teacher: Pages.teacherHome, admin: Pages.adminHome };
  if (name === 'home') return home[u.role]();
  if (name === 'profile') return Pages.profile();
  if (name === 'courses' && !is('teacher')) return Pages.courses();
  if (name === 'results' && is('student')) return Pages.results();
  if (name === 'grading' && is('teacher')) return Pages.grading();
  if (name === 'users' && is('admin')) return Pages.users();
  if (name === 'report' && !is('student')) return is('teacher') ? Pages.teacherReport() : Pages.schoolReport();
  const c = name === 'course' && Store.course(id), l = name === 'lesson' && Store.lesson(id), a = (name === 'work' || name === 'grade') && Store.assessment(id);
  if (c && is('student')) return Pages.studentCourse(c);
  if (c && (is('admin') || Store.teaches(c))) return Pages.staffCourse(c);
  if (l && is('student')) return Pages.studentLesson(l);
  if (a && name === 'work' && is('student')) return Pages.studentWork(a);
  if (a && name === 'grade' && Store.teaches(Store.course(a.course_id))) return Pages.grade(a);
  return Pages.blocked('It does not exist, or your account cannot use it.');
}
function render(keepPlace) {
  const u = Store.me(), [name = '', id] = location.hash.replace(/^#\/?/, '').split('/'), app = document.getElementById('app'), y = scrollY; UI.close();
  if (!u) { if (name !== 'login' && name !== 'register') { history.replaceState(null, '', '#/login'); } app.innerHTML = String((name === 'register' ? Pages.register : Pages.login)()); }
  else {
    if (!name || name === 'login' || name === 'register') { history.replaceState(null, '', '#/home'); return render(); }
    const inside = { course: u.role === 'teacher' ? 'home' : 'courses', lesson: 'courses', work: 'courses', grade: 'grading' }[name] || name;
    app.innerHTML = String(h`<a class="skip" href="#main" data-skip>Skip to content</a><header class="top"><a class="brand" href="#/home">${LOGO} ELMS</a><nav aria-label="Main">${MENU[u.role].map(([to, label]) => h`<a href="#/${to}"${new Html(to === inside ? ' aria-current="page"' : '')}>${label}</a>`)}</nav><div class="account"><a href="#/profile"${new Html(name === 'profile' ? ' aria-current="page"' : '')}>${u.full_name}<small>${ROLE[u.role]}</small></a>${UI.button('logout', '', 'Log out', 'quiet small')}</div></header>
      <main id="main" tabindex="-1">${page(name, id, u)}</main><footer><p>Prototype for System Analysis II, Group 3. Changes stay in this browser only.</p>${UI.button('reset-ask', '', 'Reset sample data', 'quiet small')}</footer>`);
  }
  const title = app.querySelector('h1'); document.title = (title ? title.textContent + ' | ' : '') + 'ELMS';
  if (keepPlace === true) scrollTo(0, y); else { scrollTo(0, 0); if (render.ready && title) title.focus({ preventScroll: true }); } render.ready = true;
}
function fail(place, message) { const box = place && place.querySelector('.error'); if (box) { box.textContent = message; box.hidden = false; } else UI.toast(message); }
Actions.close = () => UI.close();
Actions['reset-ask'] = () => UI.dialog('Reset sample data?', h`<p>This deletes every change made in this browser and logs you out.</p><div class="actions">${UI.button('reset', '', 'Reset', 'primary')}${UI.button('close', '', 'Keep my changes', 'quiet')}</div>`);
Actions.reset = () => { Store.reset(); go('#/login'); return 'Sample data is back to the start'; };

document.addEventListener('click', e => {
  if (e.target.closest('[data-skip]')) { e.preventDefault(); document.getElementById('main').focus(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  // An action returns a message when it changed something; the page is then drawn again
  try { const message = Actions[b.dataset.act](b.dataset.id, b); if (message) { if (Store.me() && !['sample-file', 'csv-class', 'csv-school'].includes(b.dataset.act)) render(true); UI.toast(message); } } catch (err) { fail(b.closest('dialog, form'), err.message); }
});
document.addEventListener('submit', e => {
  const form = e.target.closest('[data-form]'); if (!form) return; e.preventDefault();
  try { const hash = location.hash, message = Forms[form.dataset.form](Object.fromEntries(new FormData(form)), form.dataset.id); if (message) { if (location.hash === hash) render(true); UI.toast(message); } } catch (err) { fail(form, err.message); const box = form.querySelector('.error'); if (box) box.scrollIntoView({ block: 'nearest' }); }
});
document.addEventListener('change', e => { const s = e.target.closest('[data-role]'); if (!s) return; try { const u = Store.setRole(s.dataset.role, s.value); UI.toast(`${u.full_name} is now ${u.role === 'admin' ? 'an admin' : 'a ' + u.role}.`); } catch (err) { s.value = Store.user(s.dataset.role).role; UI.toast(err.message); } });
document.addEventListener('input', e => { if (!e.target.matches('[data-filter]')) return; const q = e.target.value.trim().toLowerCase(); let n = 0; document.querySelectorAll('#users tbody tr').forEach(r => { const hit = (r.cells[0].textContent + ' ' + r.cells[1].textContent).toLowerCase().includes(q); r.hidden = !hit; n += hit; }); document.getElementById('no-users').hidden = n > 0; });
addEventListener('hashchange', () => render());
render();
