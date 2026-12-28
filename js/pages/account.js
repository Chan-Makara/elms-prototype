/* Function 1, User Management: log in, register and profile (all users) */
const paper = () => { // always the original sample quiz, never the work of a real student
  const s = window.ELMS_DATA.submissions[0], a = window.ELMS_DATA.assessments[0];
  const questions = a.questions.split(/\s(?=\d\.\s)/), answers = s.answer.split(/\s(?=\d\.\s)/);
  return h`<figure class="paper"><figcaption>${a.title}</figcaption>${UI.mark(s.score, a.max_score, true)}<ol>${questions.map((q, i) => h`<li>${q.replace(/^\d\.\s*/, '')}<em>${(answers[i] || '').replace(/^\d\.\s*/, '')}</em></li>`)}</ol><p class="pen">${s.feedback}</p></figure>`;
};
const front = (title, lead, body) => h`<div class="front"><section class="front-form"><p class="brand">${LOGO} E-Learning Management System</p><h1 tabindex="-1">${title}</h1><p class="lead">${lead}</p>${body}</section><aside class="front-side">${paper()}</aside></div>`;

Pages.login = () => front('Log in', 'Study your lessons, hand in your work and see your grades.', h`
  ${UI.form('login', '', [UI.field('email', 'Email', { type: 'email', auto: 'username' }), UI.field('password', 'Password', { type: 'password', auto: 'current-password' })], 'Log in', UI.link('#/register', 'Create an account', 'quiet'))}
  <div class="demo"><h2>Try a sample account</h2><p>All sample accounts use the password ${Store.DEMO_PASSWORD}.</p><div class="actions">${[[4, 'Student'], [2, 'Teacher'], [1, 'Admin']].map(([id, label]) => UI.button('demo-login', id, label))}</div></div>`);
Pages.register = () => front('Create an account', 'New accounts are student accounts. If you teach, ask an admin to change your role.', h`
  ${UI.form('register', '', [UI.field('full_name', 'Full name', { auto: 'name', max: 100 }), UI.field('email', 'Email', { type: 'email', auto: 'username', max: 150 }), UI.field('password', 'Password', { type: 'password', auto: 'new-password', note: 'At least 8 characters. This is a prototype, so do not use a real password.' })], 'Create account', UI.link('#/login', 'I have an account', 'quiet'))}`);
Pages.profile = () => { const u = Store.me(); return h`${UI.head('Your profile', `${ROLE[u.role]} account, created ${showDate(u.created_at)}`)}
  <div class="columns"><section><h2>Your details</h2>${UI.form('profile', '', [UI.field('full_name', 'Full name', { value: u.full_name, auto: 'name', max: 100 }), UI.field('email', 'Email', { type: 'email', value: u.email, auto: 'email', max: 150 })], 'Save details')}</section>
  <section><h2>Password</h2>${UI.form('password', '', [UI.field('current', 'Current password', { type: 'password', auto: 'current-password' }), UI.field('password', 'New password', { type: 'password', auto: 'new-password', note: 'At least 8 characters.' })], 'Change password')}</section></div>`; };

Forms.login = f => { Store.login(f.email, f.password); go('#/home'); };
Forms.register = f => { Store.register(f); go('#/home'); return 'Account created'; };
Forms.profile = f => { Store.saveProfile(f); return 'Details saved'; };
Forms.password = f => { Store.changePassword(f); return 'Password changed'; };
Actions['demo-login'] = id => { const f = document.querySelector('[data-form=login]'); f.email.value = Store.user(id).email; f.password.value = Store.DEMO_PASSWORD; f.requestSubmit(); };
Actions.logout = () => { Store.logout(); go('#/login'); };
