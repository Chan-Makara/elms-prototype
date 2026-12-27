/* Pages used by more than one role: announcements, profile, timetable, notifications */
(() => {
  const { esc, icon, head, card, badge, button, table, field, form, date, dateTime, time, DAYS, empty } = UI;

  /* ---- timetable (class_schedule) ---- */
  UI.timetable = offeringIds => {
    const rows = Store.all('class_schedule', s => offeringIds.includes(s.offering_id)).sort((a, b) => a.start_time.localeCompare(b.start_time));
    if (!rows.length) return empty('No classes scheduled', 'Your timetable appears here after the Academic Office adds it.');
    const today = new Date(Store.TODAY + 'T12:00:00').getDay() || 7;
    return `<div class="week">${[1, 2, 3, 4, 5].map(d => `<section class="day ${d === today ? 'today' : ''}"><h3>${DAYS[d]}${d === today ? ' <span>Today</span>' : ''}</h3>${rows.filter(s => s.day_of_week === d).map(s => {
      const o = Store.offering(s.offering_id);
      return `<a class="slot" href="#/course/${o.offering_id}"><b>${time(s.start_time)}–${time(s.end_time)}</b><strong>${esc(o.course.title)}</strong><small>${esc(Store.room(s.room_id).room_code)} · ${esc(o.class_group.class_code)} · ${esc(o.teacher.full_name)}</small></a>`;
    }).join('') || '<p class="muted">No class</p>'}</section>`).join('')}</div>`;
  };

  /* ---- announcements (Function 5.0) ---- */
  const CATEGORIES = ['General', 'Regulation', 'Examination', 'Schedule'];
  let filter = 'All';
  Actions.filterAnnouncements = el => { filter = el.dataset.value; App.render(); };

  UI.announcementItem = a => `<article class="announcement"><div class="meta">${badge(a.category, 'info')}${a.is_pinned ? `<span class="pinned">${icon('pin')}Pinned</span>` : ''}<span>${a.class_id ? 'Class ' + esc(Store.classOf(a.class_id).class_code) : 'Whole school'}</span></div>
    <h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small>${esc(Store.user(a.author_id).full_name)}, ${dateTime(a.published_at)}</small></article>`;

  Pages.shared.announcements = u => {
    const list = Store.announcements(u).filter(a => filter === 'All' || a.category === filter);
    const office = u.role === 'Academic Office';
    return head('Announcements', 'School news, regulations, exam and schedule information.', office ? button('New announcement', 'data-action="newAnnouncement"', 'primary', 'plus') : '') +
      `<div class="chips" role="group" aria-label="Filter by category">${['All', ...CATEGORIES].map(c => `<button type="button" data-action="filterAnnouncements" data-value="${c}" aria-pressed="${c === filter}">${c}</button>`).join('')}</div>` +
      (list.length ? `<div class="stack">${list.map(UI.announcementItem).join('')}</div>` : empty('Nothing in this category yet', 'Choose another category to see more announcements.'));
  };

  Actions.newAnnouncement = () => UI.modal('New announcement', form('announcement',
    field('Title', 'title', { attrs: 'maxlength="200"' }) + field('Category', 'category', { options: CATEGORIES }) +
    field('Send to', 'class_id', { required: false, options: [['', 'Whole school'], ...Store.all('class_group').map(c => [c.class_id, 'Class ' + c.class_code])] }) +
    field('Message', 'body', { type: 'textarea' }) + field('Pin to the top', 'is_pinned', { options: [['0', 'No'], ['1', 'Yes']] }), 'Publish announcement'));

  Forms.announcement = d => {
    const classId = d.class_id ? Number(d.class_id) : null;
    Store.insert('announcement', { author_id: App.user.user_id, class_id: classId, category: d.category, title: d.title.trim(), body: d.body.trim(), is_pinned: Number(d.is_pinned), published_at: Store.NOW }, 'announcement_id');
    Store.all('student', s => !classId || s.class_id === classId).forEach(s => Store.notify(s.student_id, `New announcement: ${d.title.trim()}`, 'announcements'));
    filter = 'All'; App.done('Announcement published');
  };

  /* ---- notifications ---- */
  UI.notifications = u => Store.all('notification', n => n.user_id === u.user_id).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.notification_id - a.notification_id);
  Actions.notifications = () => {
    const list = UI.notifications(App.user);
    UI.modal('Notifications', list.length ? `<div class="notes">${list.map(n => `<button type="button" class="${n.is_read ? '' : 'unread'}" data-action="openNotification" data-id="${n.notification_id}"><span>${esc(n.message)}</span><small>${dateTime(n.created_at)}</small></button>`).join('')}</div>` : empty('No notifications', 'New results, leave decisions and announcements appear here.'));
  };
  Actions.openNotification = el => {
    const n = Store.byId('notification', 'notification_id', el.dataset.id);
    Store.update(n, { is_read: 1 }); UI.closeModal();
    if (location.hash === '#/' + n.link_page) App.render(); else location.hash = '#/' + n.link_page;
  };

  /* ---- profile and settings (Function 1.0) ---- */
  Pages.shared.profile = u => {
    const s = u.role === 'Student' && Store.student(u.user_id), t = !s && Store.byId('staff', 'staff_id', u.user_id);
    const facts = s
      ? [['Student ID', u.login_id], ['Class', Store.classOf(s.class_id).class_code], ['Program', Store.byId('program', 'program_id', Store.classOf(s.class_id).program_id).program_name], ['Date of birth', date(s.date_of_birth)], ['Admitted on', date(s.admitted_on)], ['Study status', s.study_status]]
      : [['Staff ID', u.login_id], ['Department', t.department], ['Position', t.job_title]];
    return head('Profile and Settings', 'The Academic Office manages your ID and class. You can update your contact details and password.') +
      `<div class="grid two"><div class="stack">${card(u.full_name, `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`)}
      ${card('Contact details', form('contact', field('Email', 'email', { type: 'email', value: u.email }) + field('Phone', 'phone', { type: 'tel', value: u.phone }), 'Save contact details'))}</div>
      ${card('Change password', form('password', field('Current password', 'current', { type: 'password', attrs: 'autocomplete="current-password"' }) + UI.passwordFields(), 'Change password'))}</div>`;
  };
  UI.passwordFields = () => field('New password', 'next', { type: 'password', attrs: 'minlength="8" autocomplete="new-password"', hint: 'At least 8 characters, with a letter and a number.' }) + field('Repeat new password', 'repeat', { type: 'password', attrs: 'minlength="8" autocomplete="new-password"' });
  UI.checkPassword = d => {
    if (d.next.length < 8 || !/[a-z]/i.test(d.next) || !/\d/.test(d.next)) return 'Use at least 8 characters, with a letter and a number.';
    if (d.next !== d.repeat) return 'The two new passwords do not match.';
    if (d.next === Store.passwordOf(App.user.user_id)) return 'Choose a password that is different from the current one.';
  };
  Forms.contact = d => {
    if (Store.one('user_account', a => a.email === d.email.trim() && a.user_id !== App.user.user_id)) return 'Another account already uses this email.';
    Store.update(App.user, { email: d.email.trim(), phone: d.phone.trim() }); App.done('Contact details saved');
  };
  Forms.password = d => {
    if (d.current !== Store.passwordOf(App.user.user_id)) return 'The current password is not correct.';
    const error = UI.checkPassword(d); if (error) return error;
    Store.setPassword(App.user.user_id, d.next); App.done('Password changed');
  };
})();
