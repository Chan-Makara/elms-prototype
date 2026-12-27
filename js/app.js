/* Application shell: login, navigation, routing and event handling */
const App = (() => {
  const { esc, icon, field, form } = UI;
  const root = document.getElementById('app');

  /* Menu per role: [group, [[page, label, icon]]] */
  const MENU = {
    Student: [['', [['dashboard', 'Dashboard', 'home']]],
      ['Learning', [['courses', 'My Courses', 'book'], ['catalog', 'Course Catalog', 'grid'], ['schedule', 'Study Schedule', 'calendar'], ['attendance', 'Attendance', 'clipboard']]],
      ['Examination', [['exams', 'Exam Schedule', 'clock'], ['results', 'Exam Results', 'chart'], ['history', 'Academic History', 'history'], ['certificates', 'Certificates', 'award']]],
      ['Services', [['leave', 'Leave Request', 'leave'], ['announcements', 'Announcements', 'megaphone']]],
      ['Account', [['profile', 'Profile and Settings', 'user']]]],
    Teacher: [['', [['dashboard', 'Dashboard', 'home']]],
      ['Teaching', [['courses', 'My Courses', 'book'], ['schedule', 'Teaching Schedule', 'calendar'], ['attendance', 'Attendance', 'clipboard'], ['scores', 'Exam Scores', 'chart']]],
      ['Services', [['announcements', 'Announcements', 'megaphone']]], ['Account', [['profile', 'Profile and Settings', 'user']]]],
    'Academic Office': [['', [['dashboard', 'Dashboard', 'home']]],
      ['Management', [['students', 'Student Accounts', 'users'], ['offerings', 'Course Offerings', 'book'], ['exams', 'Examinations', 'clock'], ['certificates', 'Certificates', 'award'], ['attendance', 'Attendance', 'clipboard'], ['leave', 'Leave Requests', 'leave'], ['announcements', 'Announcements', 'megaphone']]],
      ['Account', [['profile', 'Profile and Settings', 'user']]]]
  };

  const mark = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 7 3 12.500l13 5.500 13-5.500zM9 17v5c4 3 10 3 14 0v-5l-7 3z"/></svg>`;

  /* ---- login and first login ---- */
  function loginPage() {
    root.innerHTML = `<main class="login"><section class="login-side">${mark}<h1>E-Learning Management System</h1><p>Courses, exams, results and student services in one place.</p></section>
      <section class="login-form"><h2 tabindex="-1">Log in</h2><p class="muted">Use the ID you received from the Academic Office.</p>
      ${form('login', field('Student or staff ID', 'login_id', { attrs: 'autocomplete="username" autofocus' }) + field('Password', 'password', { type: 'password', attrs: 'autocomplete="current-password"' }), 'Log in')}
      <p class="muted">No account or forgot your password? Contact the Academic Office. Students cannot register themselves.</p>
      <div class="demo"><strong>Demo accounts</strong><small>Choose one to fill in the form. Password: ${Store.DEFAULT_PASSWORD}</small><div>${[['S250001', 'Student'], ['S250006', 'First login'], ['T002', 'Teacher'], ['A001', 'Academic Office']].map(([id, l]) => `<button type="button" data-action="demo" data-id="${id}">${l}<small>${id}</small></button>`).join('')}</div></div></section></main>`;
  }
  Actions.demo = el => { const f = root.querySelector('form'); f.login_id.value = el.dataset.id; f.password.value = Store.DEFAULT_PASSWORD; f.querySelector('button').focus(); };
  Forms.login = d => { const r = Store.login(d.login_id, d.password); if (r.error) return r.error; if (/^#\/dashboard$/.test(location.hash)) render(); else location.hash = '#/dashboard'; };

  function firstLoginPage(u) {
    root.innerHTML = `<main class="login single"><section class="login-form"><h1 tabindex="-1">Choose your own password</h1><p class="muted">Welcome, ${esc(u.full_name)}. This is your first login, so please replace the password you received.</p>${form('firstPassword', UI.passwordFields(), 'Save and continue')}<button type="button" class="btn quiet" data-action="logout">Log out</button></section></main>`;
  }
  Forms.firstPassword = d => { const error = UI.checkPassword(d); if (error) return error; Store.setPassword(App.user.user_id, d.next); render(); UI.toast('Password saved'); };

  /* ---- main layout ---- */
  function layout(u, page, content) {
    const unread = UI.notifications(u).filter(n => !n.is_read).length, on = page === 'course' ? 'courses' : page;
    root.innerHTML = `<a class="skip" href="#content" data-action="skip">Skip to content</a>
      <aside class="sidebar" id="sidebar"><div class="brand">${mark}<span>ELMS<small>${esc(u.role)}</small></span></div>
        <nav aria-label="Main menu">${MENU[u.role].map(([g, items]) => `${g ? `<h2>${g}</h2>` : ''}${items.map(([p, l, i]) => `<a href="#/${p}" ${p === on ? 'aria-current="page"' : ''}>${icon(i)}${l}</a>`).join('')}`).join('')}</nav>
        <button type="button" class="reset" data-action="resetDemo">Reset demo data</button></aside>
      <div class="scrim" data-action="menu"></div>
      <div class="main"><header class="topbar"><button type="button" class="icon-btn menu-btn" data-action="menu" aria-label="Open menu" aria-controls="sidebar">${icon('menu')}</button>
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-action="notifications" aria-label="Notifications, ${unread} unread">${icon('bell')}${unread ? `<b>${unread}</b>` : ''}</button>
        <a class="who" href="#/profile"><span aria-hidden="true">${esc(u.full_name.split(' ').map(w => w[0]).join(''))}</span><div>${esc(u.full_name)}<small>${esc(u.login_id)}</small></div></a>
        <button type="button" class="icon-btn" data-action="logout" aria-label="Log out">${icon('logout')}</button></header>
        <main id="content">${content}</main></div>`;
  }

  let lastRoute = null;
  function render() {
    const u = App.user = Store.current();
    document.body.classList.remove('menu-open');
    if (!u || !u.is_active) { lastRoute = null; document.title = 'Log in | ELMS'; return loginPage(); }
    if (u.must_change_password) { document.title = 'First login | ELMS'; return firstLoginPage(u); }
    const [page = 'dashboard', ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const view = Pages[u.role][page] || Pages.shared[page];
    if (!view) { location.replace('#/dashboard'); return; }
    layout(u, page, view(u, args));
    const h1 = root.querySelector('#content h1'); document.title = `${h1 ? h1.textContent : 'ELMS'} | ELMS`;
    const route = u.user_id + location.hash; if (lastRoute !== null && route !== lastRoute) { window.scrollTo(0, 0); if (h1) h1.focus({ preventScroll: true }); } lastRoute = route;
  }
  const done = message => { UI.closeModal(); render(); UI.toast(message); };

  Actions.menu = () => document.body.classList.toggle('menu-open');
  Actions.skip = () => root.querySelector('#content h1').focus();
  Actions.logout = () => { Store.logout(); UI.closeModal(); render(); };
  Actions.resetDemo = () => UI.modal('Reset demo data?', `<p>This removes every change you made in the prototype and restores the sample data.</p><div class="form-actions">${UI.button('Reset data', 'data-action="confirmReset"')}${UI.button('Keep my changes', 'data-action="closeModal"', 'quiet')}</div>`);
  Actions.confirmReset = () => { Store.reset(); if (!Store.current()) Store.logout(); done('Sample data restored'); };

  /* ---- events: data-action for clicks, data-form for forms ---- */
  document.addEventListener('click', e => { const el = e.target.closest('[data-action]'); if (el && Actions[el.dataset.action]) { if (el.tagName === 'A') e.preventDefault(); Actions[el.dataset.action](el); } });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target; if (!f.dataset.form) return;
    const error = Forms[f.dataset.form](Object.fromEntries(new FormData(f)));
    const p = f.querySelector('.form-error'); if (error && p) { p.textContent = error; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); }
  });
  /* live filters keep the focus while the page updates */
  document.addEventListener('input', e => {
    const f = e.target.closest('[data-live]'); if (!f) return;
    const name = f.dataset.live; Forms['live' + name[0].toUpperCase() + name.slice(1)](Object.fromEntries(new FormData(f)));
    const key = e.target.name, pos = e.target.type === 'search' ? e.target.selectionStart : null; render();
    const again = root.querySelector(`[data-live="${name}"] [name="${key}"]`); again.focus(); if (pos !== null) again.setSelectionRange(pos, pos);
  });
  window.addEventListener('hashchange', render);

  return { user: null, render, done };
})();
App.render();
